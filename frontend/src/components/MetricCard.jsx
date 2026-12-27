import React from 'react';

export default function MetricCard({
  label,
  value,
  unit,
  icon: Icon,
  accent = 'blue',
  subLeft,
  subRight,
  progress,
  progressColor,
  alert = false,
  muted = false,
  smallText = false,
}) {
  return (
    <div
      className={`glass-card interactive metric-card ${alert ? 'alert-ring' : ''} ${muted ? 'muted-card' : ''}`}
    >
      <div className="metric-top">
        <span className="metric-label">{label}</span>
        {Icon && (
          <div className={`metric-icon ${accent}`}>
            <Icon size={18} />
          </div>
        )}
      </div>

      <div className={`metric-value ${smallText ? 'small-text' : ''}`}>
        {value}
        {unit && <span className="metric-unit">{unit}</span>}
      </div>

      {typeof progress === 'number' && (
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${Math.max(0, Math.min(100, progress))}%`,
              backgroundColor: progressColor || '#2563eb',
            }}
          />
        </div>
      )}

      {(subLeft || subRight) && (
        <div className="metric-sub">
          <span>{subLeft}</span>
          <span>{subRight}</span>
        </div>
      )}
    </div>
  );
}
