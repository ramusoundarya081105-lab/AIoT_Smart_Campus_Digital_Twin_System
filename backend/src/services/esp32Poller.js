import { getEsp32Config, validateEsp32Host, normalizePath } from '../config.js';

/**
 * Strictly parses incoming ESP32 JSON payload.
 * Never fabricates or substitutes missing sensor values with fake numbers.
 */
function parseEsp32Payload(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('ESP32 response is not a valid JSON object.');
  }

  const toFiniteOrNull = (v) => {
    if (v === null || v === undefined || v === '') return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };

  const toUpperStringOrNull = (v) => {
    if (v === null || v === undefined) return null;
    const s = String(v).trim();
    return s ? s.toUpperCase() : null;
  };

  const students = toFiniteOrNull(raw.students);
  const temperature = toFiniteOrNull(raw.temperature);
  const humidity = toFiniteOrNull(raw.humidity);
  const waterLevel = toFiniteOrNull(raw.waterLevel);

  return {
    students: students !== null ? Math.max(0, Math.round(students)) : null,
    classroom: toUpperStringOrNull(raw.classroom),
    temperature: temperature !== null ? Number(temperature.toFixed(1)) : null,
    humidity: humidity !== null ? Number(humidity.toFixed(1)) : null,
    light: toUpperStringOrNull(raw.light),
    waterLevel: waterLevel !== null ? Number(Math.min(100, Math.max(0, waterLevel)).toFixed(1)) : null,
    waterStatus: toUpperStringOrNull(raw.waterStatus),
  };
}

export const UNAVAILABLE_SENSORS = [
  {
    id: 'energy-ina219',
    name: 'Energy Monitoring (INA219)',
    sensorType: 'INA219 Voltage / Current / Power',
    status: 'Sensor Not Connected',
    message: 'INA219 hardware is not currently installed. No live power readings are generated.',
    phase: 'Planned Hardware Expansion',
  },
  {
    id: 'air-quality',
    name: 'Air Quality Sensor',
    sensorType: 'Indoor Air Quality / CO₂ / VOC',
    status: 'Sensor Not Connected',
    message: 'Air quality sensor hardware is not currently available. No live AQI readings are generated.',
    phase: 'Planned Hardware Expansion',
  },
  {
    id: 'classroom-2',
    name: 'Classroom 2 Telemetry',
    sensorType: 'ESP32 Node #2 (IR, DHT11, LED)',
    status: 'Sensor Not Connected',
    message: 'Additional ESP32 node has not yet been deployed for Building B (Classroom 2).',
    phase: 'Planned Hardware Expansion',
  },
];

class Esp32Poller {
  constructor() {
    this.timer = null;
    this.inFlightPromise = null;
    this.latest = null;
    this.rawLatest = null;
    this.history = [];

    this.state = {
      status: 'connecting', // 'connecting' | 'connected' | 'stale' | 'disconnected'
      lastAttemptedAt: null,
      lastSuccessAt: null,
      lastUpdated: null,
      latencyMs: null,
      consecutiveFailures: 0,
      totalPolls: 0,
      successfulPolls: 0,
      lastError: null,
    };
  }

  start() {
    this.stop();
    // Perform immediate first fetch, then schedule recurring interval
    this.pollOnce();
    this.scheduleNext();
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  resetForNewTarget() {
    this.latest = null;
    this.rawLatest = null;
    this.state.status = 'connecting';
    this.state.lastSuccessAt = null;
    this.state.lastUpdated = null;
    this.state.latencyMs = null;
    this.state.consecutiveFailures = 0;
    this.state.lastError = null;
    this.history = [];
  }

  reschedule() {
    this.stop();
    const promise = this.pollOnce();
    this.scheduleNext();
    return promise;
  }

  scheduleNext() {
    const cfg = getEsp32Config();
    this.timer = setInterval(() => {
      this.pollOnce();
    }, cfg.pollIntervalMs);
    if (typeof this.timer.unref === 'function') {
      this.timer.unref();
    }
  }

  pollOnce() {
    if (this.inFlightPromise) return this.inFlightPromise;
    this.inFlightPromise = this._executePoll().finally(() => {
      this.inFlightPromise = null;
    });
    return this.inFlightPromise;
  }

  async _executePoll() {
    const cfg = getEsp32Config();
    const url = cfg.esp32Url;
    const startedAt = Date.now();
    this.state.lastAttemptedAt = new Date(startedAt).toISOString();
    this.state.totalPolls += 1;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), cfg.timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Connection: 'close',
        },
        signal: controller.signal,
        cache: 'no-store',
      });

      const latencyMs = Date.now() - startedAt;

      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText || ''}`.trim());
      }

      const rawJson = await response.json();
      const parsed = parseEsp32Payload(rawJson);
      const nowIso = new Date().toISOString();

      this.latest = parsed;
      this.rawLatest = rawJson;
      this.state.status = 'connected';
      this.state.lastSuccessAt = nowIso;
      this.state.lastUpdated = nowIso;
      this.state.latencyMs = latencyMs;
      this.state.consecutiveFailures = 0;
      this.state.successfulPolls += 1;
      this.state.lastError = null;

      // Record real reading in in-memory ring buffer
      this.history.push({
        timestamp: nowIso,
        students: parsed.students,
        classroom: parsed.classroom,
        temperature: parsed.temperature,
        humidity: parsed.humidity,
        light: parsed.light,
        waterLevel: parsed.waterLevel,
        waterStatus: parsed.waterStatus,
        latencyMs,
      });

      const maxPoints = cfg.maxHistoryPoints;
      if (this.history.length > maxPoints) {
        this.history.splice(0, this.history.length - maxPoints);
      }
    } catch (err) {
      this.state.consecutiveFailures += 1;
      this.state.latencyMs = null;
      if (err.name === 'AbortError') {
        this.state.lastError = `Request timed out after ${cfg.timeoutMs} ms (${url})`;
      } else {
        this.state.lastError = err.message || `Failed to reach ESP32 at ${url}`;
      }

      if (this.latest && this.state.lastSuccessAt) {
        this.state.status = 'stale';
      } else {
        this.state.status = 'disconnected';
      }
    } finally {
      clearTimeout(timeoutId);
    }

    return this.getLatestSnapshot();
  }

  getComputedStatus() {
    const cfg = getEsp32Config();
    if (!this.state.lastSuccessAt || !this.latest) {
      return this.state.totalPolls === 0 ? 'connecting' : 'disconnected';
    }
    const ageMs = Date.now() - new Date(this.state.lastSuccessAt).getTime();
    if (this.state.consecutiveFailures > 0 || ageMs > cfg.staleAfterMs) {
      return 'stale';
    }
    return 'connected';
  }

  getLatestSnapshot() {
    const cfg = getEsp32Config();
    const computedStatus = this.getComputedStatus();
    const dataAgeMs = this.state.lastSuccessAt
      ? Math.max(0, Date.now() - new Date(this.state.lastSuccessAt).getTime())
      : null;

    const waterLevel = this.latest?.waterLevel ?? null;
    const isLowWater = waterLevel !== null && waterLevel <= cfg.lowWaterThreshold;

    return {
      connection: {
        status: computedStatus,
        isConnected: computedStatus === 'connected',
        isStale: computedStatus === 'stale',
        isDisconnected: computedStatus === 'disconnected',
        esp32Ip: cfg.esp32Ip,
        esp32Url: cfg.esp32Url,
        pollIntervalMs: cfg.pollIntervalMs,
        timeoutMs: cfg.timeoutMs,
        staleAfterMs: cfg.staleAfterMs,
        lastAttemptedAt: this.state.lastAttemptedAt,
        lastSuccessAt: this.state.lastSuccessAt,
        lastUpdated: this.state.lastUpdated,
        dataAgeMs,
        latencyMs: this.state.latencyMs,
        consecutiveFailures: this.state.consecutiveFailures,
        totalPolls: this.state.totalPolls,
        successfulPolls: this.state.successfulPolls,
        error: this.state.lastError,
      },
      data: this.latest, // null if no real reading has ever been received
      alerts: {
        lowWaterThreshold: cfg.lowWaterThreshold,
        lowWaterWarning: isLowWater,
        lowWaterMessage: isLowWater
          ? `Water level is critically low (${waterLevel}%). Threshold is ${cfg.lowWaterThreshold}%.`
          : null,
      },
      classroom2: {
        id: 'classroom-2',
        name: 'Classroom 2',
        status: 'Sensor Not Connected',
        data: null,
      },
      unavailableSensors: UNAVAILABLE_SENSORS,
      storage: {
        mode: 'in-memory',
        permanentEnabled: false,
        historyCount: this.history.length,
        maxHistoryPoints: cfg.maxHistoryPoints,
        message: 'Permanent MySQL historical storage is not yet enabled. Recent readings are kept in memory only.',
      },
      serverTime: new Date().toISOString(),
    };
  }

  getHistory(limit) {
    const cfg = getEsp32Config();
    const n = Number.parseInt(limit, 10);
    const points =
      Number.isFinite(n) && n > 0 ? this.history.slice(-Math.min(n, cfg.maxHistoryPoints)) : [...this.history];

    return {
      storageMode: 'in-memory',
      permanentEnabled: false,
      count: points.length,
      maxHistoryPoints: cfg.maxHistoryPoints,
      message: 'Showing actual live readings buffered in memory. Permanent MySQL storage is not yet enabled.',
      points,
    };
  }

  clearHistory() {
    this.history = [];
  }

  async testConnection(candidateIp, candidatePath) {
    const hostCheck = validateEsp32Host(candidateIp);
    if (!hostCheck.valid) {
      return { reachable: false, error: hostCheck.error };
    }
    const normPath = normalizePath(candidatePath || '/data');
    if (!normPath) {
      return { reachable: false, error: 'Invalid endpoint path.' };
    }

    const cfg = getEsp32Config();
    const url = `http://${hostCheck.host}${normPath}`;
    const startedAt = Date.now();
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), cfg.timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Connection: 'close',
        },
        signal: controller.signal,
        cache: 'no-store',
      });
      const latencyMs = Date.now() - startedAt;
      if (!response.ok) {
        return {
          reachable: false,
          url,
          latencyMs,
          error: `Device responded with HTTP ${response.status}`,
        };
      }
      const rawJson = await response.json();
      const parsed = parseEsp32Payload(rawJson);
      return {
        reachable: true,
        url,
        latencyMs,
        sampleData: parsed,
      };
    } catch (err) {
      return {
        reachable: false,
        url,
        error:
          err.name === 'AbortError'
            ? `Timed out after ${cfg.timeoutMs} ms reaching ${url}`
            : err.message || `Could not reach ${url}`,
      };
    } finally {
      clearTimeout(timeoutId);
    }
  }
}

export const esp32Poller = new Esp32Poller();
