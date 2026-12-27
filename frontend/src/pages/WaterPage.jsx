import React from 'react';
import { AlertTriangle, Clock, Droplets, Gauge, Waves } from 'lucide-react';
import { LiveLineChart } from '../components/SensorCharts';
import { formatTimestamp } from '../utils/formatters';

export default function WaterPage({ snapshot, history, effectiveStatus }) {
  const data = snapshot?.data || null;
  const conn = snapshot?.connection || null;
  const threshold = snapshot?.alerts?.lowWaterThreshold ?? 20;
  const level = data?.waterLevel ?? null;
  const isLow = level !== null && level <= threshold;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {isLow && (
        <div className="alert-banner critical" style={{ marginBottom: 0 }}>
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>Critical Low-Water Warning:</strong> Current tank level is <strong>{level}%</strong>, which is at or below the{' '}
            <strong>{threshold}%</strong> alert threshold. Refill action recommended.
          </div>
        </div>
      )}

      <div className="two-col-grid">
        {/* Visual Animated Tank Card */}
        <div className="glass-card card-pad">
          <div className="card-header">
            <div className="card-title-group">
              <h3>Campus Overhead Water Tank</h3>
              <p>HC-SR04 Ultrasonic Level Sensor (ESP32 Live)</p>
            </div>
            <span className={`tag ${isLow ? 'tag-rose' : level != null ? 'tag-blue' : 'tag-slate'}`}>
              {data?.waterStatus ?? 'Unavailable'}
            </span>
          </div>

          <div className="tank-visual-wrap">
            <div className="tank-cylinder" aria-label="Water storage tank level gauge">
              {level !== null && (
                <div
                  className={`tank-water-fill ${isLow ? 'low' : 'normal'}`}
                  style={{ height: `${Math.max(0, Math.min(100, level))}%` }}
                />
              )}
              <div className="tank-threshold-line" style={{ bottom: `${threshold}%` }}>
                <span className="tank-threshold-label">LOW {threshold}%</span>
              </div>
              <div className="tank-percent-overlay">
                {level !== null ? `${level}%` : '—'}
              </div>
            </div>

            <div className="info-list" style={{ flex: 1, minWidth: 200 }}>
              <div className="info-row">
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Gauge size={14} color="#0284c7" /> Current Level
                </span>
                <strong className="mono">{level !== null ? `${level}%` : '—'}</strong>
              </div>
              <div className="info-row">
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Droplets size={14} color="#0284c7" /> Tank Status
                </span>
                <strong>{data?.waterStatus ?? 'Unavailable'}</strong>
              </div>
              <div className="info-row">
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={14} color="#dc2626" /> Low-Water Alert
                </span>
                <strong>&le; {threshold}%</strong>
              </div>
              <div className="info-row">
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Waves size={14} color="#475569" /> Signal State
                </span>
                <strong style={{ textTransform: 'capitalize' }}>{effectiveStatus}</strong>
              </div>
              <div className="info-row">
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={14} color="#475569" /> Last Reading
                </span>
                <strong className="mono">{formatTimestamp(conn?.lastUpdated)}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Future Water Refill Prediction + Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <LiveLineChart
            title="Real-Time Water Level"
            subtitle="Actual HC-SR04 readings buffered in memory"
            history={history}
            field="waterLevel"
            color={isLow ? '#dc2626' : '#0284c7'}
            fillColor={isLow ? 'rgba(220, 38, 38, 0.14)' : 'rgba(2, 132, 199, 0.13)'}
            unit="%"
            min={0}
            max={100}
          />

          <div className="future-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h4 style={{ fontSize: 14, fontWeight: 700, color: '#334155' }}>
                Water Refill Prediction (ML)
              </h4>
              <span className="tag tag-blue">Pending Phase</span>
            </div>
            <p style={{ fontSize: 12.5, color: '#64748b', lineHeight: 1.5 }}>
              Time-to-empty forecasting using Python, Pandas, and Scikit-learn requires historical water depletion records in MySQL. Module stub is ready at{' '}
              <span className="mono">machine-learning/water_refill_prediction.py</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
