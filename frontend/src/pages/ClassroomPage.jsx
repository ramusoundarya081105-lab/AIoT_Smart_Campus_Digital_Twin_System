import React from 'react';
import {
  Building2,
  Droplets,
  Lightbulb,
  Thermometer,
  Users,
  WifiOff,
  Cpu,
} from 'lucide-react';
import { formatTimestamp } from '../utils/formatters';

export default function ClassroomPage({ snapshot, effectiveStatus }) {
  const data = snapshot?.data || null;
  const conn = snapshot?.connection || null;
  const lightOn = data?.light === 'ON';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="two-col-grid">
        {/* Classroom 1 — Live ESP32 */}
        <div className="glass-card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div className="card-title-group">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Building2 size={18} color="#2563eb" /> Classroom 1 (Block A)
              </h3>
              <p>Connected to live ESP32 microcontroller</p>
            </div>
            <span
              className={`tag ${
                effectiveStatus === 'connected'
                  ? 'tag-emerald'
                  : effectiveStatus === 'stale'
                    ? 'tag-amber'
                    : 'tag-rose'
              }`}
            >
              {effectiveStatus === 'connected'
                ? 'Live'
                : effectiveStatus === 'stale'
                  ? 'Stale'
                  : 'Disconnected'}
            </span>
          </div>

          <div className="led-bulb-box">
            <div className={`led-bulb-circle ${lightOn ? 'on' : 'off'}`}>
              <Lightbulb size={24} />
            </div>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Automatic LED Lighting</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: '#0f172a' }}>
                {data?.light ?? 'Unavailable'}
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>
                {data?.light === 'ON'
                  ? 'Lights energized based on classroom occupancy'
                  : data?.light === 'OFF'
                    ? 'Lights turned off automatically (standby)'
                    : 'Waiting for valid ESP32 light field'}
              </div>
            </div>
          </div>

          <div className="info-list">
            <div className="info-row">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={15} color="#2563eb" /> Student Count (2× IR)
              </span>
              <strong className="mono">{data?.students != null ? data.students : '—'}</strong>
            </div>
            <div className="info-row">
              <span>Occupancy State</span>
              <span className={`tag ${data?.classroom === 'OCCUPIED' ? 'tag-emerald' : 'tag-blue'}`}>
                {data?.classroom ?? 'Unavailable'}
              </span>
            </div>
            <div className="info-row">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Thermometer size={15} color="#d97706" /> Temperature (DHT11)
              </span>
              <strong className="mono">
                {data?.temperature != null ? `${data.temperature} °C` : '—'}
              </strong>
            </div>
            <div className="info-row">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Droplets size={15} color="#0284c7" /> Humidity (DHT11)
              </span>
              <strong className="mono">
                {data?.humidity != null ? `${data.humidity} %` : '—'}
              </strong>
            </div>
            <div className="info-row">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Cpu size={15} color="#475569" /> Last Updated
              </span>
              <strong className="mono">{formatTimestamp(conn?.lastUpdated)}</strong>
            </div>
          </div>
        </div>

        {/* Classroom 2 — Not Connected */}
        <div
          className="glass-card card-pad"
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: 'rgba(248, 250, 252, 0.8)',
            borderStyle: 'dashed',
            borderColor: 'rgba(148, 163, 184, 0.45)',
          }}
        >
          <div className="card-header">
            <div className="card-title-group">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#475569' }}>
                <Building2 size={18} color="#64748b" /> Classroom 2 (Block B)
              </h3>
              <p>Awaiting secondary ESP32 sensor node</p>
            </div>
            <span className="tag tag-slate">Sensor Not Connected</span>
          </div>

          <div style={{ textAlign: 'center', padding: '26px 12px' }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: '#e2e8f0',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 14px',
              }}
            >
              <WifiOff size={26} color="#64748b" />
            </div>
            <h4 style={{ fontSize: 16, fontWeight: 700, color: '#334155', marginBottom: 6 }}>
              Sensor Not Connected
            </h4>
            <p style={{ fontSize: 13, color: '#64748b', maxWidth: 340, margin: '0 auto', lineHeight: 1.55 }}>
              Physical hardware for Classroom 2 has not yet been installed. No simulated or placeholder live values are generated for this room.
            </p>
          </div>

          <div className="info-list">
            <div className="info-row">
              <span>IR Occupancy Counters</span>
              <span className="tag tag-slate">Not Connected</span>
            </div>
            <div className="info-row">
              <span>DHT11 Temperature / Humidity</span>
              <span className="tag tag-slate">Not Connected</span>
            </div>
            <div className="info-row">
              <span>Automatic LED Relay</span>
              <span className="tag tag-slate">Not Connected</span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Payload Inspector */}
      <div className="glass-card card-pad">
        <div className="card-header">
          <div className="card-title-group">
            <h3>Classroom 1 Raw Telemetry Payload</h3>
            <p>
              Exact validated JSON received from <span className="mono">{conn?.esp32Url || 'ESP32'}</span> via backend proxy
            </p>
          </div>
          <span className="tag tag-blue mono">GET /api/sensors/latest</span>
        </div>
        <pre className="code-block">
          {data ? JSON.stringify(data, null, 2) : '// No real ESP32 reading received yet.'}
        </pre>
      </div>
    </div>
  );
}
