import React, { useState } from 'react';
import { Clock, Menu, RefreshCw } from 'lucide-react';
import Sidebar, { NAV_ITEMS } from './components/Sidebar';
import { useSensorData } from './hooks/useSensorData';
import {
  formatRelativeAge,
  formatTimestamp,
  getConnectionCssClass,
  getConnectionLabel,
} from './utils/formatters';

import OverviewPage from './pages/OverviewPage';
import DigitalTwinPage from './pages/DigitalTwinPage';
import ClassroomPage from './pages/ClassroomPage';
import WaterPage from './pages/WaterPage';
import EnergyPage from './pages/EnergyPage';
import AnalyticsPage from './pages/AnalyticsPage';
import AssistantPage from './pages/AssistantPage';
import SettingsPage from './pages/SettingsPage';

const PAGE_SUBTITLES = {
  overview: 'Real-time ESP32 monitoring & smart campus summary',
  twin: 'Interactive Three.js miniature campus synced with live IoT hardware',
  classroom: 'Occupancy, climate, and automated LED lighting status',
  water: 'HC-SR04 overhead water tank monitoring and low-level alerts',
  energy: 'INA219 power monitoring & air quality expansion hub',
  analytics: 'Real-time in-memory sensor telemetry trends & ML roadmap',
  assistant: 'Gemini API campus intelligence (pending backend activation)',
  settings: 'ESP32 proxy endpoint, polling cadence, and alert thresholds',
};

export default function App() {
  const [activePage, setActivePage] = useState('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const {
    snapshot,
    history,
    storageInfo,
    backendError,
    modulesStatus,
    effectiveStatus,
    nowMs,
    refreshNow,
    reloadAll,
    reloadModules,
    clearHistory,
  } = useSensorData(2000);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshNow();
    } finally {
      setTimeout(() => setRefreshing(false), 300);
    }
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === activePage) || NAV_ITEMS[0];
  const lastUpdated = snapshot?.connection?.lastUpdated;
  const esp32Url = snapshot?.connection?.esp32Url;
  const lowWaterWarning = Boolean(snapshot?.alerts?.lowWaterWarning);

  const renderPage = () => {
    switch (activePage) {
      case 'twin':
        return (
          <DigitalTwinPage
            snapshot={snapshot}
            effectiveStatus={effectiveStatus}
            nowMs={nowMs}
          />
        );
      case 'classroom':
        return (
          <ClassroomPage
            snapshot={snapshot}
            effectiveStatus={effectiveStatus}
          />
        );
      case 'water':
        return (
          <WaterPage
            snapshot={snapshot}
            history={history}
            effectiveStatus={effectiveStatus}
          />
        );
      case 'energy':
        return <EnergyPage snapshot={snapshot} />;
      case 'analytics':
        return (
          <AnalyticsPage
            history={history}
            storageInfo={storageInfo}
            clearHistory={clearHistory}
          />
        );
      case 'assistant':
        return (
          <AssistantPage
            snapshot={snapshot}
            modulesStatus={modulesStatus}
          />
        );
      case 'settings':
        return (
          <SettingsPage
            modulesStatus={modulesStatus}
            onConfigSaved={() => {
              reloadAll();
              reloadModules();
            }}
          />
        );
      case 'overview':
      default:
        return (
          <OverviewPage
            snapshot={snapshot}
            history={history}
            effectiveStatus={effectiveStatus}
            backendError={backendError}
            nowMs={nowMs}
            onNavigate={setActivePage}
          />
        );
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        activePage={activePage}
        onSelect={setActivePage}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        connectionStatus={effectiveStatus}
        esp32Url={esp32Url}
        lowWaterWarning={lowWaterWarning}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={19} />
            </button>
            <div className="topbar-title-group">
              <h1>
                {activePage === 'overview'
                  ? 'AIoT-Powered Smart Campus Digital Twin'
                  : activeNav.label}
              </h1>
              <p>{PAGE_SUBTITLES[activePage]}</p>
            </div>
          </div>

          <div className="topbar-right">
            <div className="timestamp-pill" title={lastUpdated ? `Exact: ${lastUpdated}` : 'No reading received yet'}>
              <Clock size={14} color="#64748b" />
              <span>
                {lastUpdated
                  ? `${formatTimestamp(lastUpdated)} · ${formatRelativeAge(lastUpdated, nowMs)}`
                  : 'Waiting for data'}
              </span>
            </div>

            <div className={`status-pill ${getConnectionCssClass(effectiveStatus)}`}>
              <span className={`status-dot ${effectiveStatus === 'connected' ? 'pulse' : ''}`} />
              {getConnectionLabel(effectiveStatus)}
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-icon"
              onClick={handleManualRefresh}
              title="Poll ESP32 immediately"
              aria-label="Poll ESP32 immediately"
            >
              <RefreshCw
                size={15}
                style={{
                  transition: 'transform 0.35s ease',
                  transform: refreshing ? 'rotate(360deg)' : 'none',
                }}
              />
            </button>
          </div>
        </header>

        <main className="page-content" key={activePage}>
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
