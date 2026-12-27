export function formatTimestamp(isoString) {
  if (!isoString) return 'Never';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return 'Invalid';
  return d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatShortTime(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatRelativeAge(isoString, nowMs = Date.now()) {
  if (!isoString) return 'No data yet';
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return 'Unknown';
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 2) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ${diffSec % 60}s ago`;
  const hr = Math.floor(min / 60);
  return `${hr}h ${min % 60}m ago`;
}

export function getConnectionLabel(status) {
  switch (status) {
    case 'connected':
      return 'Live Connected';
    case 'stale':
      return 'Stale Data';
    case 'disconnected':
      return 'Disconnected';
    case 'backend-offline':
      return 'Backend Offline';
    default:
      return 'Connecting...';
  }
}

export function getConnectionCssClass(status) {
  if (status === 'connected') return 'connected';
  if (status === 'stale') return 'stale';
  if (status === 'disconnected' || status === 'backend-offline') return 'disconnected';
  return 'connecting';
}

export function exportHistoryToCsv(points) {
  if (!Array.isArray(points) || points.length === 0) return;
  const headers = [
    'timestamp',
    'students',
    'classroom',
    'temperature_C',
    'humidity_pct',
    'light',
    'waterLevel_pct',
    'waterStatus',
    'latencyMs',
  ];
  const rows = points.map((p) =>
    [
      p.timestamp ?? '',
      p.students ?? '',
      p.classroom ?? '',
      p.temperature ?? '',
      p.humidity ?? '',
      p.light ?? '',
      p.waterLevel ?? '',
      p.waterStatus ?? '',
      p.latencyMs ?? '',
    ].join(',')
  );
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `smart-campus-session-${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
