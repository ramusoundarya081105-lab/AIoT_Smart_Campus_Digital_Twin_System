import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BACKEND_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(BACKEND_ROOT, '..');

// Load backend/.env if present, otherwise fallback to root .env
const backendEnvPath = path.join(BACKEND_ROOT, '.env');
const rootEnvPath = path.join(WORKSPACE_ROOT, '.env');
if (fs.existsSync(backendEnvPath)) {
  dotenv.config({ path: backendEnvPath });
} else if (fs.existsSync(rootEnvPath)) {
  dotenv.config({ path: rootEnvPath });
}

const RUNTIME_CONFIG_DIR = path.join(BACKEND_ROOT, 'data');
const RUNTIME_CONFIG_PATH = path.join(RUNTIME_CONFIG_DIR, 'runtime-config.json');

const ENV_DEFAULTS = {
  esp32Ip: (process.env.ESP32_IP || '10.30.92.159').trim(),
  esp32EndpointPath: normalizePath(process.env.ESP32_ENDPOINT_PATH || '/data'),
  pollIntervalMs: clampInt(process.env.ESP32_POLL_INTERVAL_MS, 2000, 1000, 60000),
  timeoutMs: clampInt(process.env.ESP32_TIMEOUT_MS, 4500, 500, 15000),
  staleAfterMs: clampInt(process.env.ESP32_STALE_AFTER_MS, 10000, 2000, 120000),
  maxHistoryPoints: clampInt(process.env.MAX_HISTORY_POINTS, 180, 20, 2000),
  lowWaterThreshold: clampInt(process.env.LOW_WATER_THRESHOLD, 20, 1, 95),
};

function clampInt(val, fallback, min, max) {
  const n = Number.parseInt(val, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function normalizePath(input) {
  if (typeof input !== 'string' || !input.trim()) return '/data';
  const trimmed = input.trim();
  if (!trimmed.startsWith('/')) return `/${trimmed}`;
  // Disallow whitespace, traversal, protocol tricks
  if (/[\s?#\\]/.test(trimmed) || trimmed.includes('..')) {
    return null;
  }
  return trimmed;
}

/**
 * Validates an IPv4 address (optionally with :port) or simple local hostname.
 * Strictly rejects protocols, paths, credentials, and control chars.
 */
export function validateEsp32Host(rawHost) {
  if (typeof rawHost !== 'string') return { valid: false, error: 'IP address must be a string.' };
  const host = rawHost.trim();
  if (!host) return { valid: false, error: 'ESP32 IP address is required.' };
  if (host.includes('://') || /[\s/?#@\\]/.test(host)) {
    return {
      valid: false,
      error: 'Enter only the IP address or hostname (e.g. 10.30.92.159), without http:// or path.',
    };
  }

  let hostname = host;
  let port = null;
  if (host.includes(':')) {
    const parts = host.split(':');
    if (parts.length !== 2) {
      return { valid: false, error: 'Invalid host:port format.' };
    }
    hostname = parts[0];
    if (!/^\d+$/.test(parts[1])) {
      return { valid: false, error: 'Port must be a number between 1 and 65535.' };
    }
    port = Number.parseInt(parts[1], 10);
    if (port < 1 || port > 65535) {
      return { valid: false, error: 'Port must be between 1 and 65535.' };
    }
  }

  // IPv4 check
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(hostname);
  if (ipv4Match) {
    const octets = ipv4Match.slice(1).map((o) => Number.parseInt(o, 10));
    if (octets.some((o) => o < 0 || o > 255)) {
      return { valid: false, error: 'Each IPv4 octet must be between 0 and 255.' };
    }
    return { valid: true, host: port ? `${hostname}:${port}` : hostname };
  }

  // Hostname / mDNS (.local) check
  const hostnameRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  if (hostnameRegex.test(hostname) && hostname.length <= 253) {
    return { valid: true, host: port ? `${hostname}:${port}` : hostname };
  }

  return { valid: false, error: 'Invalid IPv4 address or hostname.' };
}

function loadRuntimeOverride() {
  try {
    if (!fs.existsSync(RUNTIME_CONFIG_PATH)) return {};
    const raw = fs.readFileSync(RUNTIME_CONFIG_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    const override = {};
    if (parsed.esp32Ip && validateEsp32Host(parsed.esp32Ip).valid) {
      override.esp32Ip = validateEsp32Host(parsed.esp32Ip).host;
    }
    if (parsed.esp32EndpointPath && normalizePath(parsed.esp32EndpointPath)) {
      override.esp32EndpointPath = normalizePath(parsed.esp32EndpointPath);
    }
    if (parsed.pollIntervalMs !== undefined) {
      override.pollIntervalMs = clampInt(parsed.pollIntervalMs, ENV_DEFAULTS.pollIntervalMs, 1000, 60000);
    }
    if (parsed.timeoutMs !== undefined) {
      override.timeoutMs = clampInt(parsed.timeoutMs, ENV_DEFAULTS.timeoutMs, 500, 15000);
    }
    if (parsed.lowWaterThreshold !== undefined) {
      override.lowWaterThreshold = clampInt(parsed.lowWaterThreshold, ENV_DEFAULTS.lowWaterThreshold, 1, 95);
    }
    return override;
  } catch {
    return {};
  }
}

let runtimeOverride = loadRuntimeOverride();

export const serverConfig = {
  port: clampInt(process.env.PORT, 5000, 1, 65535),
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  envDefaults: { ...ENV_DEFAULTS },
};

export function getEsp32Config() {
  const merged = {
    ...ENV_DEFAULTS,
    ...runtimeOverride,
  };
  return {
    ...merged,
    esp32Url: `http://${merged.esp32Ip}${merged.esp32EndpointPath}`,
    isRuntimeOverride: Object.keys(runtimeOverride).length > 0,
    overriddenFields: Object.keys(runtimeOverride),
    envDefaultIp: ENV_DEFAULTS.esp32Ip,
    envDefaultPath: ENV_DEFAULTS.esp32EndpointPath,
  };
}

export function updateEsp32Config(partial) {
  const next = { ...runtimeOverride };

  if (partial.esp32Ip !== undefined) {
    const check = validateEsp32Host(partial.esp32Ip);
    if (!check.valid) return { ok: false, error: check.error };
    next.esp32Ip = check.host;
  }

  if (partial.esp32EndpointPath !== undefined) {
    const norm = normalizePath(partial.esp32EndpointPath);
    if (!norm) return { ok: false, error: 'Invalid endpoint path. Example: /data' };
    next.esp32EndpointPath = norm;
  }

  if (partial.pollIntervalMs !== undefined) {
    const val = Number.parseInt(partial.pollIntervalMs, 10);
    if (Number.isNaN(val) || val < 1000 || val > 60000) {
      return { ok: false, error: 'Poll interval must be between 1000 and 60000 ms.' };
    }
    next.pollIntervalMs = val;
  }

  if (partial.timeoutMs !== undefined) {
    const val = Number.parseInt(partial.timeoutMs, 10);
    if (Number.isNaN(val) || val < 500 || val > 15000) {
      return { ok: false, error: 'Timeout must be between 500 and 15000 ms.' };
    }
    next.timeoutMs = val;
  }

  if (partial.lowWaterThreshold !== undefined) {
    const val = Number.parseInt(partial.lowWaterThreshold, 10);
    if (Number.isNaN(val) || val < 1 || val > 95) {
      return { ok: false, error: 'Low water threshold must be between 1 and 95%.' };
    }
    next.lowWaterThreshold = val;
  }

  runtimeOverride = next;
  persistRuntimeOverride();
  return { ok: true, config: getEsp32Config() };
}

export function resetEsp32Config() {
  runtimeOverride = {};
  try {
    if (fs.existsSync(RUNTIME_CONFIG_PATH)) {
      fs.unlinkSync(RUNTIME_CONFIG_PATH);
    }
  } catch {
    // non-fatal
  }
  return getEsp32Config();
}

function persistRuntimeOverride() {
  try {
    fs.mkdirSync(RUNTIME_CONFIG_DIR, { recursive: true });
    fs.writeFileSync(RUNTIME_CONFIG_PATH, JSON.stringify(runtimeOverride, null, 2), 'utf8');
  } catch (err) {
    console.warn('[config] Could not persist runtime-config.json:', err.message);
  }
}

export function getFutureModulesEnvFlags() {
  return {
    dbEnabled: process.env.DB_ENABLED === 'true',
    dbHost: process.env.DB_HOST || 'localhost',
    dbName: process.env.DB_NAME || 'smart_campus_twin',
    geminiEnabled: process.env.GEMINI_ENABLED === 'true',
    geminiKeyConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim()),
    geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    mlEnabled: process.env.ML_SERVICE_ENABLED === 'true',
    mlServiceUrl: process.env.ML_SERVICE_URL || 'http://localhost:8000',
  };
}
