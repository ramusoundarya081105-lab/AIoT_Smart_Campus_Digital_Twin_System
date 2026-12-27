import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  RefreshCw,
  RotateCcw,
  Save,
  Server,
  Wifi,
  AlertCircle,
  BrainCircuit,
  Bot,
} from 'lucide-react';
import { api } from '../api/client';

export default function SettingsPage({ modulesStatus, onConfigSaved }) {
  const [form, setForm] = useState({
    esp32Ip: '10.30.92.159',
    esp32EndpointPath: '/data',
    pollIntervalMs: 2000,
    timeoutMs: 4500,
    lowWaterThreshold: 20,
  });
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [testResult, setTestResult] = useState(null);

  const loadConfig = async () => {
    setLoading(true);
    try {
      const cfg = await api.getConfig();
      setForm({
        esp32Ip: cfg.esp32Ip,
        esp32EndpointPath: cfg.esp32EndpointPath,
        pollIntervalMs: cfg.pollIntervalMs,
        timeoutMs: cfg.timeoutMs,
        lowWaterThreshold: cfg.lowWaterThreshold,
      });
      setMeta(cfg);
    } catch (err) {
      setFeedback({ type: 'critical', message: `Failed to load config: ${err.message}` });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    setFeedback(null);
    try {
      const res = await api.testConfig({
        esp32Ip: form.esp32Ip,
        esp32EndpointPath: form.esp32EndpointPath,
      });
      setTestResult(res);
    } catch (err) {
      setTestResult(err.payload || { reachable: false, error: err.message });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await api.updateConfig({
        esp32Ip: form.esp32Ip.trim(),
        esp32EndpointPath: form.esp32EndpointPath.trim(),
        pollIntervalMs: Number(form.pollIntervalMs),
        timeoutMs: Number(form.timeoutMs),
        lowWaterThreshold: Number(form.lowWaterThreshold),
      });
      setMeta(res.config);
      setFeedback({
        type: 'info',
        message: `Configuration saved and applied! Backend is now polling ${res.config.esp32Url} every ${res.config.pollIntervalMs} ms.`,
      });
      if (onConfigSaved) onConfigSaved();
    } catch (err) {
      setFeedback({ type: 'critical', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setFeedback(null);
    setTestResult(null);
    try {
      const res = await api.resetConfig();
      setMeta(res.config);
      setForm({
        esp32Ip: res.config.esp32Ip,
        esp32EndpointPath: res.config.esp32EndpointPath,
        pollIntervalMs: res.config.pollIntervalMs,
        timeoutMs: res.config.timeoutMs,
        lowWaterThreshold: res.config.lowWaterThreshold,
      });
      setFeedback({
        type: 'info',
        message: `Reset to environment default (${res.config.esp32Url}).`,
      });
      if (onConfigSaved) onConfigSaved();
    } catch (err) {
      setFeedback({ type: 'critical', message: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {feedback && (
        <div className={`alert-banner ${feedback.type}`} style={{ marginBottom: 0 }}>
          {feedback.type === 'critical' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="two-col-grid">
        {/* ESP32 Configuration Form */}
        <form className="glass-card card-pad" onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div className="card-title-group">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Wifi size={18} color="#2563eb" /> ESP32 Hardware Endpoint
              </h3>
              <p>Dynamically configure the backend proxy target (OPPO hotspot)</p>
            </div>
            {meta?.isRuntimeOverride && <span className="tag tag-amber">Custom Override</span>}
          </div>

          {loading ? (
            <div className="empty-state">
              <RefreshCw size={22} /> Loading configuration...
            </div>
          ) : (
            <>
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="esp32Ip">ESP32 IP Address / Host</label>
                  <input
                    id="esp32Ip"
                    type="text"
                    value={form.esp32Ip}
                    onChange={(e) => setForm((f) => ({ ...f, esp32Ip: e.target.value }))}
                    placeholder="10.30.92.159"
                    className="mono"
                  />
                  <small>Default from env: {meta?.envDefaultIp || '10.30.92.159'}</small>
                </div>

                <div className="field">
                  <label htmlFor="esp32Path">API Endpoint Path</label>
                  <input
                    id="esp32Path"
                    type="text"
                    value={form.esp32EndpointPath}
                    onChange={(e) => setForm((f) => ({ ...f, esp32EndpointPath: e.target.value }))}
                    placeholder="/data"
                    className="mono"
                  />
                  <small>Existing firmware serves JSON at /data</small>
                </div>

                <div className="field">
                  <label htmlFor="pollInterval">Poll Interval (ms)</label>
                  <input
                    id="pollInterval"
                    type="number"
                    min="1000"
                    max="60000"
                    step="500"
                    value={form.pollIntervalMs}
                    onChange={(e) => setForm((f) => ({ ...f, pollIntervalMs: e.target.value }))}
                  />
                  <small>Recommended: 2000 ms (2 seconds)</small>
                </div>

                <div className="field">
                  <label htmlFor="timeoutMs">Request Timeout (ms)</label>
                  <input
                    id="timeoutMs"
                    type="number"
                    min="500"
                    max="15000"
                    step="500"
                    value={form.timeoutMs}
                    onChange={(e) => setForm((f) => ({ ...f, timeoutMs: e.target.value }))}
                  />
                  <small>Marks stale if device does not reply</small>
                </div>

                <div className="field">
                  <label htmlFor="lowWater">Low-Water Warning Threshold (%)</label>
                  <input
                    id="lowWater"
                    type="number"
                    min="1"
                    max="95"
                    value={form.lowWaterThreshold}
                    onChange={(e) => setForm((f) => ({ ...f, lowWaterThreshold: e.target.value }))}
                  />
                  <small>Triggers warning banner and red 3D tank tint</small>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, paddingTop: 4 }}>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  <Save size={14} /> {saving ? 'Saving...' : 'Save & Apply'}
                </button>
                <button type="button" className="btn btn-secondary" disabled={testing} onClick={handleTest}>
                  <Wifi size={14} /> {testing ? 'Testing...' : 'Test Connection'}
                </button>
                <button type="button" className="btn btn-ghost" disabled={saving} onClick={handleReset}>
                  <RotateCcw size={14} /> Reset Default
                </button>
              </div>

              {testResult && (
                <div className={`alert-banner ${testResult.reachable ? 'info' : 'critical'}`} style={{ marginBottom: 0 }}>
                  <div style={{ width: '100%' }}>
                    <strong>
                      {testResult.reachable
                        ? `Reachable! (${testResult.latencyMs} ms)`
                        : 'Unreachable'}
                    </strong>{' '}
                    <span className="mono">{testResult.url}</span>
                    {testResult.error && <div style={{ marginTop: 4 }}>{testResult.error}</div>}
                    {testResult.sampleData && (
                      <pre className="code-block" style={{ marginTop: 8 }}>
                        {JSON.stringify(testResult.sampleData, null, 2)}
                      </pre>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </form>

        {/* Future Modules Status Diagnostics */}
        <div className="glass-card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div className="card-title-group">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Server size={18} color="#2563eb" /> Platform Modules & Roadmap
              </h3>
              <p>Modular services prepared for upcoming phases</p>
            </div>
          </div>

          <div className="info-list">
            <div className="info-row">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Database size={15} color="#2563eb" /> MySQL Historical Storage
              </span>
              <span className="tag tag-blue">{modulesStatus?.database?.phase || 'Next Phase'}</span>
            </div>
            <div className="info-row">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <BrainCircuit size={15} color="#2563eb" /> Python ML Engine
              </span>
              <span className="tag tag-blue">{modulesStatus?.machineLearning?.phase || 'Later Phase'}</span>
            </div>
            <div className="info-row">
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bot size={15} color="#2563eb" /> Gemini AI Assistant
              </span>
              <span className="tag tag-blue">{modulesStatus?.aiAssistant?.phase || 'Later Phase'}</span>
            </div>
          </div>

          <div style={{ padding: 14, borderRadius: 12, background: 'rgba(239, 246, 255, 0.72)', border: '1px solid rgba(59, 130, 246, 0.16)', fontSize: 12.5, color: '#334155', lineHeight: 1.55 }}>
            <strong>Environment Variable Tip:</strong> Copy <span className="mono">.env.example</span> to{' '}
            <span className="mono">backend/.env</span> to persist permanent configuration such as{' '}
            <span className="mono">ESP32_IP</span>, future MySQL credentials, and{' '}
            <span className="mono">GEMINI_API_KEY</span>. Secrets never leave the backend server.
          </div>

          <div style={{ padding: 14, borderRadius: 12, background: 'rgba(248, 250, 252, 0.85)', border: '1px solid #e2e8f0', fontSize: 12, color: '#475569', lineHeight: 1.5 }}>
            <strong>Firmware Protection:</strong> Changes on this page only adjust the Node.js backend polling URL. Your existing ESP32 firmware is never modified.
          </div>
        </div>
      </div>
    </div>
  );
}
