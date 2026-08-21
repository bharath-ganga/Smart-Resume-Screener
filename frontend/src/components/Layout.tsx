import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Zap, Users, Briefcase, ExternalLink } from 'lucide-react';

const navItems = [
  { to: '/',          label: 'Dashboard', icon: LayoutDashboard },
  { to: '/screener',  label: 'Screener',  icon: Zap },
  { to: '/candidates',label: 'Candidates',icon: Users },
  { to: '/jobs',      label: 'Jobs',      icon: Briefcase },
];

export default function Layout() {
  return (
    <div className="app-layout">
      {/* Sidebar */}
      <nav className="sidebar">
        <div className="sidebar-logo">
          <h1>Smart Resume<br />Screener</h1>
          <span>Powered by Gemini AI</span>
        </div>

        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}

        {/* Footer */}
        <div style={{ marginTop: 'auto', padding: '16px 24px', borderTop: '1px solid var(--border)' }}>
          <a
            href="https://github.com/bharath-ganga/Smart-Resume-Screener"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 text-muted text-sm"
            style={{ textDecoration: 'none' }}
          >
            <ExternalLink size={16} />
            View on GitHub
          </a>
          <div className="text-xs text-muted mt-2" style={{ opacity: 0.5 }}>
            AI Resume Analyzer v2.0
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
