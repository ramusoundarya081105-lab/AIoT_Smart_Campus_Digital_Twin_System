import React from 'react';
import { Bot, Lock, MessageSquare, Send, ShieldCheck, Sparkles } from 'lucide-react';

export default function AssistantPage({ snapshot, modulesStatus }) {
  const ai = modulesStatus?.aiAssistant;
  const data = snapshot?.data || null;

  const samplePrompts = [
    'Summarize Classroom 1 occupancy and ambient conditions right now.',
    'Is the water storage tank level healthy or approaching refill threshold?',
    'Which smart campus sensors are currently online vs pending hardware?',
    'Recommend energy-saving actions once Classroom 1 becomes empty.',
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="alert-banner info" style={{ marginBottom: 0 }}>
        <Sparkles size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Gemini AI Assistant (Pending Activation):</strong> This assistant is planned for a later phase. All Gemini API calls will execute exclusively on the Node.js backend so API keys are <strong>never exposed in frontend code</strong>.
        </div>
      </div>

      <div className="two-col-grid">
        <div className="glass-card card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div className="card-title-group">
              <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Bot size={19} color="#2563eb" /> Campus AI Assistant
              </h3>
              <p>Context-aware assistant powered by Gemini API</p>
            </div>
            <span className="tag tag-blue">Pending Phase</span>
          </div>

          <div
            style={{
              padding: 18,
              borderRadius: 14,
              background: 'rgba(241, 245, 249, 0.72)',
              border: '1px dashed rgba(100,116,139,0.35)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>
              Planned Natural-Language Prompts
            </div>
            {samplePrompts.map((q) => (
              <div
                key={q}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 12px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.85)',
                  border: '1px solid rgba(226,232,240,0.9)',
                  fontSize: 12.5,
                  color: '#475569',
                }}
              >
                <MessageSquare size={14} color="#3b82f6" style={{ flexShrink: 0 }} />
                <span>{q}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              disabled
              placeholder="Chat activates once GEMINI_API_KEY is enabled on the backend..."
              style={{
                flex: 1,
                padding: '10px 13px',
                borderRadius: 11,
                border: '1px solid #cbd5e1',
                background: '#f8fafc',
                color: '#94a3b8',
                fontSize: 13,
              }}
            />
            <button type="button" className="btn btn-primary" disabled>
              <Send size={14} /> Send
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="glass-card card-pad">
            <div className="card-header">
              <div className="card-title-group">
                <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <ShieldCheck size={18} color="#059669" /> Security & Activation Status
                </h3>
                <p>Server-side proxy status from /api/modules/status</p>
              </div>
              <Lock size={16} color="#64748b" />
            </div>

            <div className="info-list">
              <div className="info-row">
                <span>Integration Status</span>
                <span className="tag tag-blue">{ai?.status || 'pending'}</span>
              </div>
              <div className="info-row">
                <span>Configured Model</span>
                <strong className="mono">{ai?.model || 'gemini-2.0-flash'}</strong>
              </div>
              <div className="info-row">
                <span>Backend API Key Present</span>
                <span className={`tag ${ai?.backendKeyConfigured ? 'tag-emerald' : 'tag-slate'}`}>
                  {ai?.backendKeyConfigured ? 'Yes (hidden)' : 'Not configured'}
                </span>
              </div>
              <div className="info-row">
                <span>Frontend Key Exposure</span>
                <span className="tag tag-emerald">None (Safe)</span>
              </div>
            </div>
          </div>

          <div className="glass-card card-pad">
            <div className="card-header" style={{ marginBottom: 10 }}>
              <div className="card-title-group">
                <h3>Live Context Ready for Future AI</h3>
                <p>Snapshot that the backend will pass as grounding context</p>
              </div>
            </div>
            <pre className="code-block">
              {JSON.stringify(
                {
                  classroom1: data || 'unavailable',
                  classroom2: 'Sensor Not Connected',
                  energyINA219: 'Sensor Not Connected',
                  airQuality: 'Sensor Not Connected',
                },
                null,
                2
              )}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
