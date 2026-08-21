import React, { useEffect, useState } from 'react';
import { Users, Briefcase, Star, CheckCircle, TrendingUp, FileText, Zap } from 'lucide-react';
import { getStats, getCandidates, getJobDescriptions, type DashboardStats, type Candidate, type JobDescription } from '../api';

export default function Dashboard() {
  const [stats, setStats]   = useState<DashboardStats | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs]     = useState<JobDescription[]>([]);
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
        <p>Loading dashboard…</p>
      </div>
    );
  }

  const statCards = [
    { label: 'Total Candidates', value: stats?.total_candidates ?? 0, icon: Users, color: 'purple' },
    { label: 'Job Descriptions', value: stats?.total_jobs ?? 0, icon: Briefcase, color: 'cyan' },
    { label: 'Shortlisted', value: stats?.shortlisted_total ?? 0, icon: CheckCircle, color: 'emerald' },
    { label: 'Avg Match Score', value: stats?.avg_score ? `${stats.avg_score}/10` : '—', icon: Star, color: 'rose' },
  ];

  return (
    <div>
      <div className="page-header">
        <h2>Dashboard Overview</h2>
        <p>Welcome to Smart Resume Screener — powered by Google Gemini AI</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        {statCards.map((s) => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className="stat-icon">
              <s.icon size={20} />
            </div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ gap: 24 }}>
        {/* Recent Candidates */}
        <div className="card p-6">
          <div className="section-title">
            <FileText size={16} />
            Recent Resumes
          </div>
          {candidates.length === 0 ? (
            <div className="empty-state" style={{ padding: '32px 16px' }}>
              <Users size={36} />
              <p>No resumes uploaded yet</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {candidates.slice(0, 6).map((c) => (
                <div key={c.id} className="flex items-center gap-3" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <div style={{
                    width: 36, height: 36, borderRadius: '50%',
                    background: 'rgba(124,58,237,0.15)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: 'var(--purple-400)', fontSize: 14, fontWeight: 700, flexShrink: 0
                  }}>
                    {(c.name || c.filename)?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="font-semibold truncate" style={{ fontSize: 14 }}>{c.name || c.filename}</div>
                    <div className="text-muted text-xs">{c.skills.slice(0, 3).join(' · ') || 'No skills extracted'}</div>
                  </div>
                  {c.total_experience_years != null && (
                    <div className="text-xs text-muted">{c.total_experience_years}yr</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Jobs */}
        <div className="card p-6">
          <div className="section-title">
            <Briefcase size={16} />
            Active Job Descriptions
          </div>
          {jobs.length === 0 ? (
            <div className="empty-state" style={{ padding: '32px 16px' }}>
              <Briefcase size={36} />
              <p>No job descriptions added yet</p>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {jobs.slice(0, 6).map((j) => (
                <div key={j.id} style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                  <div className="flex items-center justify-between">
                    <div className="font-semibold" style={{ fontSize: 14 }}>{j.title}</div>
                    <span className="rec-tag rec-recommend" style={{ fontSize: 11 }}>Active</span>
                  </div>
                  {j.company && <div className="text-muted text-xs mt-1">{j.company}</div>}
                  <div className="text-muted text-xs mt-1 truncate" style={{ maxWidth: 280 }}>
                    {j.description.slice(0, 80)}…
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Start Banner */}
      {stats?.total_candidates === 0 && (
        <div style={{
          marginTop: 24,
          padding: '28px 32px',
          borderRadius: 'var(--radius-lg)',
          background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(6,182,212,0.1))',
          border: '1px solid rgba(124,58,237,0.25)',
          display: 'flex', alignItems: 'center', gap: 24
        }}>
          <div style={{
            width: 56, height: 56, borderRadius: '50%',
            background: 'rgba(124,58,237,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: 'var(--purple-400)', flexShrink: 0
          }}>
            <Zap size={28} />
          </div>
          <div>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Get Started</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              Head to the <strong style={{ color: 'var(--purple-400)' }}>Screener</strong> tab to upload resumes, add a job description, and let Gemini AI score and rank your candidates automatically.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
