import React from 'react';
import { Lightbulb, PlugZap, Wind, Zap, AlertCircle } from 'lucide-react';

export default function EnergyPage({ snapshot }) {
  const light = snapshot?.data?.light ?? null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="alert-banner info" style={{ marginBottom: 0 }}>
        <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Hardware Pending:</strong> The <strong>INA219 energy monitoring sensor</strong> and{' '}
          <strong>air quality sensor</strong> are not currently connected. This platform strictly avoids generating fake live wattage, voltage, current, or AQI readings.
        </div>
      </div>

      <div className="two-col-grid">
        {/* INA219 Energy Card */}
        <div
          className="glass-card card-pad"
          style={{ background: 'rgba(248, 250, 252, 0.82)', borderStyle: 'dashed', borderColor: 'rgba(148,163,184,0.45)' }}
        >
          <div className="card-header">
            <div className="card-title-group">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Zap size={18} color="#64748b" /> Energy Monitoring (INA219)
              </h3>
              <p>Voltage, current, and real-time power draw</p>
            </div>
            <span className="tag tag-slate">Sensor Not Connected</span>
          </div>

          <div className="info-list">
            <div className="info-row">
              <span>Bus Voltage (V)</span>
              <strong className="mono">—</strong>
            </div>
            <div className="info-row">
              <span>Current Draw (mA)</span>
              <strong className="mono">—</strong>
            </div>
            <div className="info-row">
              <span>Active Power (W)</span>
              <strong className="mono">—</strong>
            </div>
            <div className="info-row">
              <span>Daily Energy Total (kWh)</span>
              <strong className="mono">—</strong>
            </div>
          </div>
        </div>

        {/* Air Quality Card */}
        <div
          className="glass-card card-pad"
          style={{ background: 'rgba(248, 250, 252, 0.82)', borderStyle: 'dashed', borderColor: 'rgba(148,163,184,0.45)' }}
        >
          <div className="card-header">
            <div className="card-title-group">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Wind size={18} color="#64748b" /> Air Quality Monitoring
              </h3>
              <p>CO₂, VOC, and indoor air quality index</p>
            </div>
            <span className="tag tag-slate">Sensor Not Connected</span>
          </div>

          <div className="info-list">
            <div className="info-row">
              <span>Air Quality Index (AQI)</span>
              <strong className="mono">—</strong>
            </div>
            <div className="info-row">
              <span>CO₂ Estimate (ppm)</span>
              <strong className="mono">—</strong>
            </div>
            <div className="info-row">
              <span>VOC Level</span>
              <strong className="mono">—</strong>
            </div>
            <div className="info-row">
              <span>Ventilation Advisory</span>
              <span className="tag tag-slate">Unavailable</span>
            </div>
          </div>
        </div>
      </div>

      {/* Real available lighting relay status + future forecasting */}
      <div className="two-col-grid">
        <div className="glass-card card-pad">
          <div className="card-header">
            <div className="card-title-group">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Lightbulb size={18} color={light === 'ON' ? '#f59e0b' : '#64748b'} /> Classroom 1 Auto-Light Relay (Live)
              </h3>
              <p>Only lighting state is available from the active ESP32</p>
            </div>
            <span className={`tag ${light === 'ON' ? 'tag-amber' : 'tag-slate'}`}>
              {light ?? 'Unavailable'}
            </span>
          </div>
          <p style={{ fontSize: 13, color: '#475569', lineHeight: 1.55 }}>
            Power savings automation is active physically via the ESP32 occupancy-based LED controller. Quantitative kWh savings will appear automatically once an INA219 sensor is integrated.
          </p>
        </div>

        <div className="future-card" style={{ justifyContent: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ fontSize: 14.5, fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: 7 }}>
              <PlugZap size={16} color="#2563eb" /> Energy Consumption Forecasting
            </h4>
            <span className="tag tag-blue">Pending Hardware & Data</span>
          </div>
          <p style={{ fontSize: 12.5, color: '#64748b', lineHeight: 1.55 }}>
            Reserved for Python / Scikit-learn load forecasting once INA219 sensor telemetry is persisted in MySQL. Placeholder script:{' '}
            <span className="mono">machine-learning/energy_forecasting.py</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
