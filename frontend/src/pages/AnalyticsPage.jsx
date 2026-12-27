import React, { useState } from 'react';
import {
  BrainCircuit,
  Database,
  Download,
  Info,
  Trash2,
  Activity,
  Droplets,
  Users,
  Zap,
} from 'lucide-react';
import { LiveLineChart } from '../components/SensorCharts';
import { exportHistoryToCsv } from '../utils/formatters';

export default function AnalyticsPage({ history, storageInfo, clearHistory }) {
  const [clearing, setClearing] = useState(false);

  const handleClear = async () => {
    setClearing(true);
    try {
      await clearHistory();
    } finally {
      setClearing(false);
    }
  };

  const futureModels = [
    {
      title: 'Occupancy Prediction',
      icon: Users,
      requires: 'Historical IR student counts in MySQL',
      status: 'Pending Data',
    },
    {
      title: 'Energy Consumption Forecasting',
      icon: Zap,
      requires: 'INA219 sensor hardware + MySQL history',
      status: 'Pending Hardware',
    },
    {
      title: 'Water Refill Prediction',
      icon: Droplets,
      requires: 'Historical HC-SR04 depletion time series',
      status: 'Pending Data',
    },
    {
      title: 'Anomaly Detection',
      icon: Activity,
      requires: 'Baseline multi-sensor dataset in MySQL',
      status: 'Pending Data',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Explicit In-Memory Storage Notice */}
      <div className="alert-banner info" style={{ marginBottom: 0, justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flex: 1, minWidth: 260 }}>
          <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />
          <div>
            <strong>In-Memory Telemetry Buffer Only:</strong> Permanent historical storage using <strong>MySQL</strong> is not yet enabled (planned for the next phase). Charts display actual live ESP32 readings captured during this backend session ({storageInfo?.count || 0} / {storageInfo?.maxHistoryPoints || 180} points).
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!history?.length}
            onClick={() => exportHistoryToCsv(history)}
          >
            <Download size={14} /> Export CSV
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!history?.length || clearing}
            onClick={handleClear}
          >
            <Trash2 size={14} /> Clear Buffer
          </button>
        </div>
      </div>

      {/* Four Real-Time Charts */}
      <div className="two-col-grid">
        <LiveLineChart
          title="Student Occupancy"
          subtitle="Real IR entry/exit student counts"
          history={history}
          field="students"
          color="#2563eb"
          fillColor="rgba(37, 99, 235, 0.14)"
          min={0}
          stepped
        />

        <LiveLineChart
          title="Temperature"
          subtitle="Real DHT11 temperature readings"
          history={history}
          field="temperature"
          color="#d97706"
          fillColor="rgba(217, 119, 6, 0.12)"
          unit="°C"
        />

        <LiveLineChart
          title="Humidity"
          subtitle="Real DHT11 relative humidity readings"
          history={history}
          field="humidity"
          color="#0ea5e9"
          fillColor="rgba(14, 165, 233, 0.12)"
          unit="%"
          min={0}
          max={100}
        />

        <LiveLineChart
          title="Water Level"
          subtitle="Real HC-SR04 tank level percentage"
          history={history}
          field="waterLevel"
          color="#059669"
          fillColor="rgba(5, 150, 105, 0.12)"
          unit="%"
          min={0}
          max={100}
        />
      </div>

      {/* Planned ML & MySQL Integration Section */}
      <div className="glass-card card-pad">
        <div className="card-header">
          <div className="card-title-group">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BrainCircuit size={18} color="#2563eb" /> Planned Machine Learning & Data Storage
            </h3>
            <p>Python, Pandas & Scikit-learn modules prepared in machine-learning/</p>
          </div>
          <span className="tag tag-slate" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <Database size={12} /> MySQL Schema Ready
          </span>
        </div>

        <div className="future-grid">
          {futureModels.map((m) => {
            const Icon = m.icon;
            return (
              <div className="future-card" key={m.title}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Icon size={17} color="#64748b" />
                  <span className="tag tag-blue">{m.status}</span>
                </div>
                <h4 style={{ fontSize: 13.5, fontWeight: 700, color: '#1e293b' }}>{m.title}</h4>
                <p style={{ fontSize: 11.5, color: '#64748b', lineHeight: 1.45 }}>{m.requires}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
