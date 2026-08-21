import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Briefcase,
  Star,
  CheckCircle,
  TrendingUp,
  FileText,
  Zap,
  ArrowRight,
  Sparkles,
  PlusCircle,
  Award,
  Layers
} from 'lucide-react';
import {
  getStats,
  getCandidates,
  getJobDescriptions,
  type DashboardStats,
  type Candidate,
  type JobDescription
} from '../api';

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs] = useState<JobDescription[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getStats().then(r => setStats(r.data)),
      getCandidates().then(r => setCandidates(r.data)),
      getJobDescriptions().then(r => setJobs(r.data)),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>Loading Intelligence Dashboard…</p>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Candidates',
      value: stats?.total_candidates ?? candidates.length,
      icon: Users,
      color: 'purple',
      change: 'Extracted via Gemini'
    },
    {
      label: 'Active Roles',
      value: stats?.total_jobs ?? jobs.length,
      icon: Briefcase,
      color: 'cyan',
      change: 'Job Profiles'
    },
    {
      label: 'Shortlisted Fits',
      value: stats?.shortlisted_total ?? 0,
      icon: CheckCircle,
      color: 'emerald',
      change: 'Score ≥ Threshold'
    },
    {
      label: 'Avg Match Score',
      value: stats?.avg_score ? `${stats.avg_score}/10` : '—',
      icon: Award,
      color: 'amber',
      change: 'AI Evaluated'
    },
  ];

  return (
    <div>
      {/* Hero Welcome Banner */}
      <div className="hero-banner">
        <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: 16 }}>
          <div>
            <div className="hero-badge">
              <Sparkles size={13} />
              <span>Next-Gen Talent Engine</span>
            </div>
            <h2 className="hero-title">Welcome to Smart Resume Screener</h2>
            <p className="hero-description">
              Intelligently parse candidate resumes, extract structured skills and experiences,
              and perform multi-dimensional matching against your job descriptions using Google Gemini AI.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              className="btn btn-secondary"
              onClick={() => navigate('/jobs')}
            >
              <PlusCircle size={16} /> Add Job Description
            </button>
            <button
              className="btn btn-primary"
              onClick={() => navigate('/screener')}
            >
              <Zap size={16} /> Launch Screener
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="stats-grid">
        {statCards.map((s) => (
          <div key={s.label} className="stat-card">
            <div className="stat-card-header">
              <span className="stat-card-title">{s.label}</span>
              <div className={`stat-icon-wrap ${s.color}`}>
                <s.icon size={18} />
              </div>
            </div>
            <div className="stat-card-value">{s.value}</div>
            <div className="stat-card-footer">
              <span>{s.change}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Main 2-Column Dashboard Layout */}
      <div className="grid-2" style={{ gap: 24 }}>
        {/* Recent Candidates */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="section-heading" style={{ margin: 0 }}>
              <Users size={18} style={{ color: 'var(--primary-400)' }} />
              <span>Candidate Roster</span>
            </div>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => navigate('/candidates')}
            >
              View All ({candidates.length}) <ArrowRight size={13} />
            </button>
          </div>

          {candidates.length === 0 ? (
            <div className="empty-state">
              <Users size={40} />
              <h3>No candidates uploaded</h3>
              <p>Upload candidate resumes in the screener to start matching</p>
              <button
                className="btn btn-primary btn-sm mt-3"
                onClick={() => navigate('/screener')}
              >
                <Zap size={14} /> Upload Resumes
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {candidates.slice(0, 5).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-3"
                  style={{
                    padding: '12px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-subtle)',
                    transition: 'var(--transition)'
                  }}
                >
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 'var(--radius-sm)',
                      background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.25), rgba(6, 182, 212, 0.2))',
                      border: '1px solid rgba(99, 102, 241, 0.3)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--primary-300)',
                      fontSize: 15,
                      fontWeight: 800,
                      flexShrink: 0
                    }}
                  >
                    {(c.name || c.filename)?.[0]?.toUpperCase() || '?'}
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="font-semibold truncate" style={{ fontSize: 14, color: '#fff' }}>
                      {c.name || c.filename}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {c.total_experience_years != null && (
                        <span className="badge badge-primary" style={{ fontSize: '10px' }}>
                          {c.total_experience_years} yrs exp
                        </span>
                      )}
                      <span className="text-muted text-xs truncate">
                        {c.skills.slice(0, 3).join(', ') || 'Skills parsed'}
                      </span>
                    </div>
                  </div>

                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigate('/candidates')}
                  >
                    Details
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Job Openings */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="section-heading" style={{ margin: 0 }}>
              <Briefcase size={18} style={{ color: 'var(--cyan-400)' }} />
              <span>Target Role Profiles</span>
            </div>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => navigate('/jobs')}
            >
              Manage Roles <ArrowRight size={13} />
            </button>
          </div>

          {jobs.length === 0 ? (
            <div className="empty-state">
              <Briefcase size={40} />
              <h3>No job descriptions added</h3>
              <p>Add target job roles to evaluate candidate fit</p>
              <button
                className="btn btn-primary btn-sm mt-3"
                onClick={() => navigate('/jobs')}
              >
                <PlusCircle size={14} /> Create Job Profile
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {jobs.slice(0, 5).map((j) => (
                <div
                  key={j.id}
                  style={{
                    padding: '14px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-tertiary)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-semibold" style={{ fontSize: 14, color: '#fff' }}>
                        {j.title}
                      </div>
                      {j.company && (
                        <div className="text-xs text-muted mt-0.5">
                          🏢 {j.company}
                        </div>
                      )}
                    </div>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => navigate('/screener')}
                    >
                      <Zap size={12} /> Screen
                    </button>
                  </div>
                  <div
                    className="text-xs text-secondary mt-2 truncate"
                    style={{ opacity: 0.8 }}
                  >
                    {j.description.slice(0, 100)}…
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
