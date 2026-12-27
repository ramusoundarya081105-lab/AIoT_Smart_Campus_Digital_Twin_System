import express from 'express';
import cors from 'cors';
import {
  serverConfig,
  getEsp32Config,
  updateEsp32Config,
  resetEsp32Config,
} from './config.js';
import { esp32Poller } from './services/esp32Poller.js';
import { getDatabaseStatus } from './services/databaseService.js';
import { getMlModulesStatus } from './services/mlService.js';
import { getAiAssistantStatus, handleAssistantQuery } from './services/aiAssistantService.js';

const app = express();

// Allow local frontend dev server & optional configured origins
const allowedOrigins = serverConfig.corsOrigin
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (curl, server health checks) and configured origins
      if (!origin || allowedOrigins.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
  })
);
app.use(express.json({ limit: '64kb' }));

// Health check
app.get('/api/health', (_req, res) => {
  const snapshot = esp32Poller.getLatestSnapshot();
  res.json({
    ok: true,
    service: 'Smart Campus Digital Twin Backend',
    uptimeSeconds: Math.round(process.uptime()),
    esp32Status: snapshot.connection.status,
    timestamp: new Date().toISOString(),
  });
});

// Latest ESP32 snapshot (proxied, never fakes data)
app.get('/api/sensors/latest', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(esp32Poller.getLatestSnapshot());
});

// Connection status summary
app.get('/api/sensors/status', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const snapshot = esp32Poller.getLatestSnapshot();
  res.json({
    connection: snapshot.connection,
    alerts: snapshot.alerts,
    storage: snapshot.storage,
  });
});

// In-memory history of actual incoming readings
app.get('/api/sensors/history', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json(esp32Poller.getHistory(req.query.limit));
});

// Clear in-memory history buffer
app.delete('/api/sensors/history', (_req, res) => {
  esp32Poller.clearHistory();
  res.json({ ok: true, message: 'In-memory reading buffer cleared.' });
});

// Trigger immediate poll
app.post('/api/sensors/poll-now', async (_req, res) => {
  const snapshot = await esp32Poller.pollOnce();
  res.json(snapshot);
});

// Get ESP32 configuration (safe: never returns secrets or API keys)
app.get('/api/config', (_req, res) => {
  res.json(getEsp32Config());
});

// Update ESP32 configuration dynamically from Settings page
app.put('/api/config', async (req, res) => {
  const prevUrl = getEsp32Config().esp32Url;
  const result = updateEsp32Config(req.body || {});
  if (!result.ok) {
    return res.status(400).json({ ok: false, error: result.error });
  }
  if (result.config.esp32Url !== prevUrl) {
    esp32Poller.resetForNewTarget();
  }
  // Immediately re-poll the new endpoint and reschedule interval
  const snapshot = await esp32Poller.reschedule();
  return res.json({
    ok: true,
    config: result.config,
    snapshot,
  });
});

// Reset configuration to .env / default values
app.post('/api/config/reset', async (_req, res) => {
  const prevUrl = getEsp32Config().esp32Url;
  const config = resetEsp32Config();
  if (config.esp32Url !== prevUrl) {
    esp32Poller.resetForNewTarget();
  }
  const snapshot = await esp32Poller.reschedule();
  res.json({ ok: true, config, snapshot });
});

// Test connectivity to a candidate ESP32 IP before saving
app.post('/api/config/test', async (req, res) => {
  const { esp32Ip, esp32EndpointPath } = req.body || {};
  const result = await esp32Poller.testConnection(esp32Ip, esp32EndpointPath);
  res.status(result.reachable ? 200 : 502).json(result);
});

// Future modules status (MySQL, ML, Gemini AI)
app.get('/api/modules/status', (_req, res) => {
  res.json({
    database: getDatabaseStatus(),
    machineLearning: getMlModulesStatus(),
    aiAssistant: getAiAssistantStatus(),
  });
});

// AI Assistant proxy stub (never exposes API keys)
app.post('/api/assistant/query', async (req, res) => {
  const result = await handleAssistantQuery(req.body?.prompt);
  res.status(result.status || 501).json(result);
});

// 404 handler for unknown API routes
app.use('/api/*', (_req, res) => {
  res.status(404).json({ ok: false, error: 'API endpoint not found.' });
});

// Error handler
app.use((err, _req, res, _next) => {
  console.error('[server] Unhandled error:', err);
  res.status(500).json({ ok: false, error: 'Internal server error.' });
});

// Start server and background ESP32 poller
app.listen(serverConfig.port, () => {
  const cfg = getEsp32Config();
  console.log('==============================================================');
  console.log(' AIoT Smart Campus Digital Twin — Backend API');
  console.log(` Listening on:   http://localhost:${serverConfig.port}`);
  console.log(` ESP32 Target:   ${cfg.esp32Url}`);
  console.log(` Poll Interval:  ${cfg.pollIntervalMs} ms (timeout ${cfg.timeoutMs} ms)`);
  console.log(` Storage Mode:   In-memory buffer (${cfg.maxHistoryPoints} pts)`);
  console.log('==============================================================');
  esp32Poller.start();
});

// Graceful shutdown
function shutdown() {
  esp32Poller.stop();
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
