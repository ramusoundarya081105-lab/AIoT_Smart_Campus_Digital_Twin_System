import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Droplets,
  Gauge,
  Lightbulb,
  Thermometer,
  Users,
  Wifi,
  WifiOff,
  Wind,
  Zap,
} from 'lucide-react';
import MetricCard from '../components/MetricCard';
import Campus3D from '../components/Campus3D';
import { LiveLineChart } from '../components/SensorCharts';
import { formatRelativeAge, getConnectionLabel } from '../utils/formatters';

export default function OverviewPage({
  snapshot,
  history,
  effectiveStatus,
  backendError,
  nowMs,
  onNavigate,
}) {
  const data = snapshot?.data || null;
  const conn = snapshot?.connection || null;
  const alerts = snapshot?.alerts || { lowWaterThreshold: 20, lowWaterWarning: false };
  const isStale = effectiveStatus === 'stale';
  const isLive = effectiveStatus === 'connected';

  const waterLevel = data?.waterLevel ?? null;
  const isLowWater = Boolean(alerts.lowWaterWarning);

  return (
    <div>
      {/* Connection / Hardware Status Alerts */}
      {backendError && (
        <div className="alert-banner critical">
          <WifiOff size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Local Backend Offline:</strong> {backendError} Make sure the Express backend is running on port 5000.
            No simulated sensor data is displayed.
          </div>
        </div>
      )}

      {!backendError && effectiveStatus === 'disconnected' && (
        <div className="alert-banner critical">
          <WifiOff size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>ESP32 Disconnected:</strong> Unable to reach{' '}
            <span className="mono">{conn?.esp32Url || 'ESP32'}</span>
            {conn?.error ? ` — ${conn.error}` : ''}. Verify the OPPO mobile hotspot and IP in Settings. No fake data is substituted.
          </div>
        </div>
      )}

      {!backendError && isStale && (
        <div className="alert-banner warning">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Stale Sensor Data:</strong> Showing the last real reading received{' '}
            {formatRelativeAge(conn?.lastUpdated, nowMs)}. Latest fetch failed
            {conn?.error ? ` (${conn.error})` : ''}. Automatic reconnection is active.
          </div>
        </div>
      )}

      {isLowWater && (
        <div className="alert-banner critical">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Low Water Warning:</strong> Tank level is at <strong>{waterLevel}%</strong>, at or below the{' '}
            <strong>{alerts.lowWaterThreshold}%</strong> safety threshold. Check water supply immediately.
          </div>
        </div>
      )}

      {/* 8 Live Monitoring Cards */}
      <div className="kpi-grid">
        <MetricCard
          label="Student Count"
          value={data?.students != null ? data.students : '—'}
          unit={data?.students != null ? (data.students === 1 ? 'student' : 'students') : ''}
          icon={Users}
          accent="blue"
          subLeft="2× IR Entry/Exit"
          subRight={isStale ? 'Stale' : isLive ? 'Classroom 1' : 'Unavailable'}
        />

        <MetricCard
          label="Classroom Occupancy"
          value={data?.classroom ?? '—'}
          icon={Building2}
          accent={data?.classroom === 'OCCUPIED' ? 'emerald' : 'blue'}
          smallText
          subLeft="Block A Status"
          subRight={
            <span className={`tag ${data?.classroom === 'OCCUPIED' ? 'tag-emerald' : data?.classroom ? 'tag-blue' : 'tag-slate'}`}>
              {data?.classroom ? (isStale ? 'Last Known' : 'Live') : 'No Data'}
            </span>
          }
        />

        <MetricCard
          label="Temperature"
          value={data?.temperature != null ? data.temperature : '—'}
          unit={data?.temperature != null ? '°C' : ''}
          icon={Thermometer}
          accent="amber"
          subLeft="DHT11 Sensor"
          subRight={isStale ? 'Stale' : isLive ? 'Ambient' : 'Unavailable'}
        />

        <MetricCard
          label="Humidity"
          value={data?.humidity != null ? data.humidity : '—'}
          unit={data?.humidity != null ? '%' : ''}
          icon={Droplets}
          accent="cyan"
          progress={data?.humidity ?? undefined}
          progressColor="#0ea5e9"
          subLeft="DHT11 Sensor"
          subRight={isStale ? 'Stale' : isLive ? 'Relative' : 'Unavailable'}
        />

        <MetricCard
          label="Automatic Light Status"
          value={data?.light ?? '—'}
          icon={Lightbulb}
          accent={data?.light === 'ON' ? 'amber' : 'slate'}
          smallText
          subLeft="Occupancy LED Control"
          subRight={
            <span className={`tag ${data?.light === 'ON' ? 'tag-amber' : data?.light === 'OFF' ? 'tag-slate' : 'tag-slate'}`}>
              {data?.light === 'ON' ? 'Illuminated' : data?.light === 'OFF' ? 'Standby' : 'No Data'}
            </span>
          }
        />

        <MetricCard
          label="Water Level"
          value={waterLevel != null ? waterLevel : '—'}
          unit={waterLevel != null ? '%' : ''}
          icon={Gauge}
          accent={isLowWater ? 'rose' : 'cyan'}
          alert={isLowWater}
          progress={waterLevel ?? undefined}
          progressColor={isLowWater ? '#ef4444' : '#0284c7'}
          subLeft="HC-SR04 Ultrasonic"
          subRight={isLowWater ? 'LOW ALERT' : `Min ${alerts.lowWaterThreshold}%`}
        />

        <MetricCard
          label="Water Tank Status"
          value={data?.waterStatus ?? '—'}
          icon={Droplets}
          accent={isLowWater ? 'rose' : 'emerald'}
          alert={isLowWater}
          smallText
          subLeft="Campus Reservoir"
          subRight={isLowWater ? 'Refill Soon' : waterLevel != null ? 'Normal' : 'No Data'}
        />

        <MetricCard
          label="ESP32 Connection"
          value={getConnectionLabel(effectiveStatus)}
          icon={effectiveStatus === 'connected' ? Wifi : WifiOff}
          accent={
            effectiveStatus === 'connected'
              ? 'emerald'
              : effectiveStatus === 'stale'
                ? 'amber'
                : effectiveStatus === 'connecting'
                  ? 'blue'
                  : 'rose'
          }
          smallText
          subLeft={conn?.latencyMs != null ? `${conn.latencyMs} ms latency` : 'No active ping'}
          subRight={conn?.esp32Ip || 'Unconfigured'}
        />
      </div>

      {/* Main Split: Interactive 3D Campus Preview + Unavailable Sensors & Snapshot */}
      <div className="overview-main-grid">
        <div className="glass-card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div className="card-title-group">
              <h3>Interactive 3D Campus Twin</h3>
              <p>Live lighting, occupancy indicators, and animated water tank</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onNavigate('twin')}
            >
              Expand 3D View <ArrowRight size={14} />
            </button>
          </div>
          <Campus3D snapshot={snapshot} compact nowMs={nowMs} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <LiveLineChart
            title="Water Level Trend"
            subtitle="Live in-memory HC-SR04 readings"
            history={history}
            field="waterLevel"
            color={isLowWater ? '#dc2626' : '#0284c7'}
            fillColor={isLowWater ? 'rgba(220, 38, 38, 0.12)' : 'rgba(2, 132, 199, 0.12)'}
            unit="%"
            min={0}
            max={100}
            short
          />

          <div className="glass-card card-pad">
            <div className="card-header" style={{ marginBottom: 10 }}>
              <div className="card-title-group">
                <h3>Hardware Expansion & Unavailable Sensors</h3>
                <p>No synthetic or simulated data is generated</p>
              </div>
              <span className="tag tag-slate">Pending</span>
            </div>
            <div className="info-list">
              <div className="info-row">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Zap size={15} color="#64748b" /> Energy Monitoring (INA219)
                </span>
                <span className="tag tag-slate">Sensor Not Connected</span>
              </div>
              <div className="info-row">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Wind size={15} color="#64748b" /> Air Quality Sensor
                </span>
                <span className="tag tag-slate">Sensor Not Connected</span>
              </div>
              <div className="info-row">
                <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Building2 size={15} color="#64748b" /> Classroom 2 (Block B)
                </span>
                <span className="tag tag-slate">Sensor Not Connected</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Quick Environment Charts */}
      <div className="two-col-grid">
        <LiveLineChart
          title="Classroom 1 Temperature"
          subtitle="DHT11 live readings (in-memory only)"
          history={history}
          field="temperature"
          color="#d97706"
          fillColor="rgba(217, 119, 6, 0.12)"
          unit="°C"
          short
        />
        <LiveLineChart
          title="Classroom 1 Humidity"
          subtitle="DHT11 live readings (in-memory only)"
          history={history}
          field="humidity"
          color="#2563eb"
          fillColor="rgba(37, 99, 235, 0.11)"
          unit="%"
          min={0}
          max={100}
          short
        />
      </div>
    </div>
  );
}
