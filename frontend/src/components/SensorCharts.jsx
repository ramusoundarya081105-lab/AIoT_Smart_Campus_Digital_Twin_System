import React, { useMemo } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Activity } from 'lucide-react';
import { formatShortTime } from '../utils/formatters';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

export function LiveLineChart({
  title,
  subtitle,
  history,
  field,
  color = '#2563eb',
  fillColor = 'rgba(37, 99, 235, 0.12)',
  unit = '',
  min,
  max,
  stepped = false,
  short = false,
  emptyMessage = 'Waiting for real ESP32 readings...',
}) {
  const validPoints = useMemo(
    () => (history || []).filter((p) => p[field] !== null && p[field] !== undefined),
    [history, field]
  );

  const chartData = useMemo(
    () => ({
      labels: validPoints.map((p) => formatShortTime(p.timestamp)),
      datasets: [
        {
          label: title,
          data: validPoints.map((p) => p[field]),
          borderColor: color,
          backgroundColor: fillColor,
          borderWidth: 2.2,
          fill: true,
          tension: stepped ? 0 : 0.36,
          stepped: stepped ? 'before' : false,
          pointRadius: validPoints.length > 40 ? 0 : 2.8,
          pointHoverRadius: 5,
          pointBackgroundColor: '#ffffff',
          pointBorderColor: color,
          pointBorderWidth: 2,
        },
      ],
    }),
    [validPoints, field, title, color, fillColor, stepped]
  );

  const options = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 280 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.92)',
          padding: 10,
          cornerRadius: 10,
          titleFont: { family: 'Inter, sans-serif', size: 11 },
          bodyFont: { family: 'JetBrains Mono, monospace', size: 12 },
          callbacks: {
            label: (ctx) => ` ${ctx.parsed.y}${unit}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            maxTicksLimit: 7,
            color: '#64748b',
            font: { size: 10.5, family: 'Inter, sans-serif' },
          },
        },
        y: {
          min,
          max,
          grid: { color: 'rgba(148, 163, 184, 0.16)' },
          ticks: {
            color: '#64748b',
            font: { size: 10.5, family: 'JetBrains Mono, monospace' },
            callback: (val) => `${val}${unit}`,
          },
        },
      },
    }),
    [min, max, unit]
  );

  return (
    <div className="glass-card card-pad">
      <div className="card-header" style={{ marginBottom: 10 }}>
        <div className="card-title-group">
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <span className="tag tag-blue mono">
          {validPoints.length > 0 ? `${validPoints[validPoints.length - 1][field]}${unit}` : '—'}
        </span>
      </div>
      <div className={`chart-box ${short ? 'short' : ''}`}>
        {validPoints.length === 0 ? (
          <div className="empty-state">
            <Activity size={24} color="#94a3b8" />
            <span>{emptyMessage}</span>
          </div>
        ) : (
          <Line data={chartData} options={options} />
        )}
      </div>
    </div>
  );
}
