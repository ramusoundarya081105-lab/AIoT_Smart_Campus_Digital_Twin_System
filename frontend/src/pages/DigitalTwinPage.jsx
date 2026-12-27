import React from 'react';
import { AlertTriangle } from 'lucide-react';
import Campus3D from '../components/Campus3D';
import { formatRelativeAge } from '../utils/formatters';

export default function DigitalTwinPage({ snapshot, effectiveStatus, nowMs }) {
  const conn = snapshot?.connection;
  const lowWater = Boolean(snapshot?.alerts?.lowWaterWarning);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {lowWater && (
        <div className="alert-banner critical" style={{ marginBottom: 0 }}>
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong>Low Water Alert:</strong> Virtual water tank is highlighted in red because level is{' '}
            {snapshot?.data?.waterLevel}% (&le; {snapshot?.alerts?.lowWaterThreshold ?? 20}%).
          </span>
        </div>
      )}

      <Campus3D snapshot={snapshot} compact={false} nowMs={nowMs} />

      <div className="glass-card card-pad" style={{ display: 'flex', flexWrap: 'wrap', gap: 18, justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ fontSize: 12.5, color: '#475569' }}>
          <strong>Controls:</strong> Left-drag to rotate • Scroll to zoom • Right-drag to pan • Click buildings or water tank to inspect live telemetry.
        </div>
        <div style={{ fontSize: 12, color: '#64748b' }}>
          ESP32 Source: <span className="mono">{conn?.esp32Url || '—'}</span> • Status:{' '}
          <strong>{effectiveStatus.toUpperCase()}</strong> • Last updated:{' '}
          {formatRelativeAge(conn?.lastUpdated, nowMs)}
        </div>
      </div>
    </div>
  );
}
