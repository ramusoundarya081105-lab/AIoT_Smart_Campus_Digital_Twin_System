import React from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Box,
  Building2,
  Cpu,
  Droplets,
  LayoutDashboard,
  Settings,
  X,
  Zap,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, section: 'Monitoring' },
  { id: 'twin', label: '3D Digital Twin', icon: Box, section: 'Monitoring' },
  { id: 'classroom', label: 'Classroom Monitoring', icon: Building2, section: 'Monitoring' },
  { id: 'water', label: 'Water Management', icon: Droplets, section: 'Resources' },
  { id: 'energy', label: 'Energy Monitoring', icon: Zap, section: 'Resources' },
  { id: 'analytics', label: 'Analytics', icon: BarChart3, section: 'Intelligence' },
  { id: 'assistant', label: 'AI Assistant', icon: Bot, section: 'Intelligence' },
  { id: 'settings', label: 'Settings', icon: Settings, section: 'System' },
];

export default function Sidebar({
  activePage,
  onSelect,
  mobileOpen,
  onCloseMobile,
  connectionStatus,
  esp32Url,
  lowWaterWarning,
}) {
  const sections = ['Monitoring', 'Resources', 'Intelligence', 'System'];

  return (
    <>
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="brand">
          <div className="brand-mark">
            <Cpu size={21} />
          </div>
          <div className="brand-text" style={{ flex: 1, minWidth: 0 }}>
            <h2>Smart Campus Twin</h2>
            <span>AIoT Resource Platform</span>
          </div>
          {mobileOpen && (
            <button
              type="button"
              className="btn-ghost btn-icon"
              onClick={onCloseMobile}
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
          )}
        </div>

        <nav className="nav-list">
          {sections.map((section) => (
            <div key={section} style={{ marginBottom: 8 }}>
              <div className="sidebar-section-label">{section}</div>
              {NAV_ITEMS.filter((n) => n.section === section).map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                let badge = null;
                if (item.id === 'twin' && connectionStatus === 'connected') {
                  badge = <span className="nav-badge live">Live</span>;
                } else if (item.id === 'water' && lowWaterWarning) {
                  badge = <span className="nav-badge alert">Low</span>;
                } else if (item.id === 'energy') {
                  badge = <span className="nav-badge">N/C</span>;
                } else if (item.id === 'assistant') {
                  badge = <span className="nav-badge pending">Pending</span>;
                }

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      onSelect(item.id);
                      onCloseMobile();
                    }}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                    {badge}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-footer-title">
            <Activity size={13} /> ESP32 Proxy Target
          </div>
          <div className="sidebar-footer-text mono">
            {esp32Url || 'http://10.30.92.159/data'}
          </div>
          <div className="sidebar-footer-text" style={{ marginTop: 4, fontSize: 10.5, color: '#64748b' }}>
            2s polling via Node.js backend
          </div>
        </div>
      </aside>
    </>
  );
}
