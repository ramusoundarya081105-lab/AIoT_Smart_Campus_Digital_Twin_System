const API_BASE = '/api';

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    cache: 'no-store',
    ...options,
  });

  const text = await response.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }

  if (!response.ok) {
    const err = new Error(json?.error || `Backend request failed (HTTP ${response.status})`);
    err.status = response.status;
    err.payload = json;
    throw err;
  }
  return json;
}

export const api = {
  getLatest: () => requestJson('/sensors/latest'),
  getHistory: (limit = 120) => requestJson(`/sensors/history?limit=${limit}`),
  clearHistory: () => requestJson('/sensors/history', { method: 'DELETE' }),
  pollNow: () => requestJson('/sensors/poll-now', { method: 'POST' }),
  getConfig: () => requestJson('/config'),
  updateConfig: (payload) =>
    requestJson('/config', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  resetConfig: () => requestJson('/config/reset', { method: 'POST' }),
  testConfig: (payload) =>
    requestJson('/config/test', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getModulesStatus: () => requestJson('/modules/status'),
};
