import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Zap,
  Users,
  Briefcase,
  ExternalLink,
  Sparkles,
  Search,
  Plus,
  ShieldCheck,
  Palette,
  Check
} from 'lucide-react';

const navItems = [
  { to: '/',           label: 'Overview',   icon: LayoutDashboard, badge: 'Live' },
  { to: '/screener',   label: 'AI Screener',icon: Zap,             badge: 'Core' },
  { to: '/candidates', label: 'Candidates', icon: Users,           badge: null },
  { to: '/jobs',       label: 'Job Roles',  icon: Briefcase,       badge: null },
];

const THEMES = [
  { id: 'monochrome', name: 'Monochrome (Black & White)', short: 'B&W', color: '#ffffff' },
  { id: 'midnight',   name: 'Midnight Indigo',            short: 'Indigo', color: '#818cf8' },
  { id: 'emerald',    name: 'Emerald Fintech',            short: 'Emerald', color: '#34d399' },
  { id: 'royalblue',  name: 'Royal Blue',                 short: 'Royal',   color: '#60a5fa' },
];

export default function Layout() {
  const location = useLocation();
  const navigate = useNavigate();

  const [theme, setTheme] = useState<string>(() => {
    return localStorage.getItem('app-theme') || 'monochrome';
  });
  const [showThemeMenu, setShowThemeMenu] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('app-theme', theme);
  }, [theme]);

  const getPageTitle = () => {
    switch (location.pathname) {
      case '/': return 'Executive Talent Dashboard';
      case '/screener': return 'AI Resume Screener & Match Engine';
      case '/candidates': return 'Candidate Intelligence Database';
      case '/jobs': return 'Job Openings & Role Profiles';
      default: return 'Smart Resume Screener';
    }
  };

  const currentThemeObj = THEMES.find(t => t.id === theme) || THEMES[0];

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo-badge">
            <Sparkles size={22} />
          </div>
          <div className="brand-text">
            <h1>Smart Resume</h1>
            <span>AI Talent Intelligence</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-title">Navigation</div>
          {navItems.map(({ to, label, icon: Icon, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span style={{ flex: 1 }}>{label}</span>
              {badge && (
                <span className="badge badge-primary" style={{ fontSize: '10px', padding: '2px 6px' }}>
                  {badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="sidebar-footer">
          <div className="system-status">
            <div className="flex items-center gap-2">
              <div className="status-dot" />
              <span className="status-text">Gemini 1.5 Flash</span>
            </div>
            <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>Online</span>
          </div>

          <a
            href="https://github.com/bharath-ganga/Smart-Resume-Screener"
            target="_blank"
            rel="noreferrer"
            className="user-profile-badge"
          >
            <div className="user-avatar">BG</div>
            <div className="user-meta">
              <div className="user-name truncate">Bharath Ganga</div>
              <div className="user-role flex items-center gap-1">
                <ExternalLink size={10} /> GitHub Repo
              </div>
            </div>
          </a>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="main-content-wrap">
        {/* Sticky Top Bar */}
        <header className="top-header">
          <div className="flex items-center gap-3">
            <div className="badge badge-cyan flex items-center gap-1.5" style={{ padding: '6px 12px' }}>
              <ShieldCheck size={14} />
              <span>Smart Screener v2.0</span>
            </div>
            <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
              {getPageTitle()}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Live Theme Switcher */}
            <div style={{ position: 'relative' }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => setShowThemeMenu(v => !v)}
                style={{ gap: 6, fontFamily: 'JetBrains Mono, monospace' }}
                title="Change Color Theme"
              >
                <div
                  style={{
                    width: 10,
                    height: 10,
                    background: currentThemeObj.color,
                    border: '1px solid #ffffff'
                  }}
                />
                <Palette size={14} />
                <span>{currentThemeObj.short}</span>
              </button>

              {showThemeMenu && (
                <>
                  <div
                    style={{ position: 'fixed', inset: 0, zIndex: 998 }}
                    onClick={() => setShowThemeMenu(false)}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 'calc(100% + 4px)',
                      background: '#0d0d10',
                      border: '1px solid #3f3f46',
                      padding: '4px',
                      width: 220,
                      zIndex: 999,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2
                    }}
                  >
                    <div style={{ padding: '6px 8px', fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
                      // SELECT THEME
                    </div>
                    {THEMES.map(t => (
                      <button
                        key={t.id}
                        onClick={() => {
                          setTheme(t.id);
                          setShowThemeMenu(false);
                        }}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '8px 10px',
                          background: theme === t.id ? '#18181e' : 'transparent',
                          border: theme === t.id ? '1px solid #3f3f46' : '1px solid transparent',
                          color: theme === t.id ? '#fff' : 'var(--text-secondary)',
                          cursor: 'pointer',
                          textAlign: 'left',
                          fontSize: 12.5,
                          fontWeight: theme === t.id ? 700 : 500,
                          fontFamily: 'Inter, sans-serif',
                          transition: 'var(--transition)'
                        }}
                      >
                        <div
                          style={{
                            width: 10,
                            height: 10,
                            background: t.color,
                            border: '1px solid #52525b'
                          }}
                        />
                        <span style={{ flex: 1 }}>{t.name}</span>
                        {theme === t.id && <Check size={14} style={{ color: '#ffffff' }} />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <button
              className="btn btn-outline btn-sm"
              onClick={() => navigate('/jobs')}
            >
              <Plus size={14} /> New Role
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => navigate('/screener')}
            >
              <Zap size={14} /> Run Screening
            </button>
          </div>
        </header>

        {/* Dynamic Page Views */}
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
