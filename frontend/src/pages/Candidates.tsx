import React, { useEffect, useState } from 'react';
import {
  Users,
  Mail,
  Phone,
  Briefcase,
  GraduationCap,
  Trash2,
  Search,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Copy,
  Check
} from 'lucide-react';
import { getCandidates, deleteCandidate, type Candidate } from '../api';

export default function Candidates() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState('');
  const [expanded, setExpanded]     = useState<number | null>(null);
  const [copiedId, setCopiedId]     = useState<string | null>(null);

  useEffect(() => {
    getCandidates()
      .then(r => setCandidates(r.data))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to remove this candidate profile?')) return;
    await deleteCandidate(id);
    setCandidates(prev => prev.filter(c => c.id !== id));
  };

  const handleCopyEmail = (email: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(email);
    setCopiedId(email);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filtered = candidates.filter(c => {
    const q = search.toLowerCase();
    return (
      !q ||
      (c.name || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      c.skills.some(s => s.toLowerCase().includes(q)) ||
      c.filename.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Loading candidate intelligence database…</p>
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2 className="page-title">
            <Users size={24} style={{ color: 'var(--primary-400)' }} />
            Candidate Intelligence Database
          </h2>
          <p className="page-subtitle">
            Structured candidate profiles extracted from resumes via Google Gemini AI.
          </p>
        </div>

        <div className="badge badge-primary" style={{ padding: '6px 14px', fontSize: '13px' }}>
          {candidates.length} Profiles Total
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="card p-4 mb-4 flex items-center justify-between" style={{ gap: 16 }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 450 }}>
          <Search
            size={16}
            style={{
              position: 'absolute',
              left: 14,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)'
            }}
          />
          <input
            className="form-input"
            style={{ paddingLeft: 40 }}
            placeholder="Search by candidate name, email, skill, or filename…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="text-xs text-muted">
          Showing <strong>{filtered.length}</strong> of {candidates.length} candidates
        </div>
      </div>

      {/* Candidates List */}
      {filtered.length === 0 ? (
        <div className="empty-state card">
          <Users size={48} />
          <h3>{search ? 'No matching candidates found' : 'No candidates in database'}</h3>
          <p>{search ? 'Try refining your search keyword' : 'Upload resumes via the AI Screener tab to populate this roster'}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {filtered.map(c => {
            const isExpanded = expanded === c.id;
            return (
              <div
                key={c.id}
                className={`card ${isExpanded ? 'card-expanded' : 'card-interactive'}`}
                style={{
                  borderColor: isExpanded ? 'rgba(99, 102, 241, 0.4)' : undefined,
                }}
                onClick={() => setExpanded(isExpanded ? null : c.id)}
              >
                <div className="p-6">
                  <div className="flex items-center justify-between" style={{ flexWrap: 'wrap', gap: 16 }}>
                    {/* Left: Avatar & Personal Info */}
                    <div className="flex items-center gap-4">
                      <div
                        style={{
                          width: 50,
                          height: 50,
                          borderRadius: 'var(--radius-md)',
                          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.3), rgba(6, 182, 212, 0.25))',
                          border: '1px solid rgba(99, 102, 241, 0.35)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 20,
                          fontWeight: 800,
                          color: 'var(--primary-300)',
                          flexShrink: 0
                        }}
                      >
                        {(c.name || c.filename)?.[0]?.toUpperCase() || '?'}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <h3 style={{ fontSize: 17, fontWeight: 700, color: '#fff' }}>
                            {c.name || c.filename}
                          </h3>
                          {c.total_experience_years != null && (
                            <span className="badge badge-cyan" style={{ fontSize: '11px' }}>
                              {c.total_experience_years} Years Experience
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-4 mt-1.5" style={{ flexWrap: 'wrap' }}>
                          {c.email && (
                            <button
                              className="flex items-center gap-1.5 text-xs text-secondary"
                              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                              onClick={e => handleCopyEmail(c.email!, e)}
                              title="Click to copy email"
                            >
                              <Mail size={13} style={{ color: 'var(--primary-400)' }} />
                              <span>{c.email}</span>
                              {copiedId === c.email ? (
                                <Check size={12} style={{ color: 'var(--emerald-400)' }} />
                              ) : (
                                <Copy size={11} style={{ opacity: 0.6 }} />
                              )}
                            </button>
                          )}

                          {c.phone && (
                            <div className="flex items-center gap-1.5 text-xs text-muted">
                              <Phone size={13} style={{ color: 'var(--emerald-400)' }} />
                              <span>{c.phone}</span>
                            </div>
                          )}

                          <div className="text-xs text-dim">
                            File: {c.filename}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right: Top Skills & Action Trigger */}
                    <div className="flex items-center gap-3">
                      <div className="skill-tags" style={{ maxWidth: 280, justifyContent: 'flex-end' }}>
                        {c.skills.slice(0, 4).map((s, i) => (
                          <span key={i} className="skill-tag">{s}</span>
                        ))}
                        {c.skills.length > 4 && (
                          <span className="badge badge-primary">+{c.skills.length - 4}</span>
                        )}
                      </div>

                      <button
                        className="btn btn-danger btn-sm"
                        onClick={e => {
                          e.stopPropagation();
                          handleDelete(c.id);
                        }}
                        title="Delete candidate profile"
                      >
                        <Trash2 size={14} />
                      </button>

                      <div style={{ color: 'var(--text-muted)', marginLeft: 4 }}>
                        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Profile Dossier */}
                  {isExpanded && c.parsed_data && (
                    <div
                      style={{
                        marginTop: 24,
                        paddingTop: 20,
                        borderTop: '1px solid var(--border-subtle)',
                        animation: 'fadeIn 0.2s ease-out'
                      }}
                    >
                      <div className="grid-2" style={{ gap: 24 }}>
                        {/* Work Experience */}
                        <div>
                          <div className="section-heading" style={{ fontSize: 14, color: 'var(--primary-400)' }}>
                            <Briefcase size={15} />
                            <span>Work Experience History</span>
                          </div>

                          {c.parsed_data.experience && c.parsed_data.experience.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                              {c.parsed_data.experience.map((exp, i) => (
                                <div
                                  key={i}
                                  style={{
                                    padding: '12px 14px',
                                    borderRadius: 'var(--radius-sm)',
                                    background: 'var(--bg-tertiary)',
                                    borderLeft: '3px solid var(--primary-500)'
                                  }}
                                >
                                  <div className="font-semibold text-sm text-primary">
                                    {exp.role || 'Role'}
                                  </div>
                                  <div className="text-xs text-muted mt-0.5">
                                    🏢 {exp.company || 'Company'} {exp.duration ? `· 🕒 ${exp.duration}` : ''}
                                  </div>
                                  {exp.description && (
                                    <p className="text-xs text-secondary mt-2" style={{ lineHeight: 1.6 }}>
                                      {exp.description}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-xs text-muted">No experience entries extracted.</div>
                          )}
                        </div>

                        {/* Education */}
                        <div>
                          <div className="section-heading" style={{ fontSize: 14, color: 'var(--cyan-400)' }}>
                            <GraduationCap size={15} />
                            <span>Education &amp; Credentials</span>
                          </div>

                          {c.parsed_data.education && c.parsed_data.education.length > 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                              {c.parsed_data.education.map((edu, i) => (
                                <div
                                  key={i}
                                  style={{
                                    padding: '12px 14px',
                                    borderRadius: 'var(--radius-sm)',
                                    background: 'var(--bg-tertiary)',
                                    borderLeft: '3px solid var(--cyan-400)'
                                  }}
                                >
                                  <div className="font-semibold text-sm text-primary">
                                    {edu.degree || 'Degree / Major'}
                                  </div>
                                  <div className="text-xs text-muted mt-0.5">
                                    🎓 {edu.institution} {edu.year ? `· 🗓️ ${edu.year}` : ''}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-xs text-muted">No education entries extracted.</div>
                          )}
                        </div>
                      </div>

                      {/* Full Skills Cloud */}
                      {c.skills.length > 0 && (
                        <div style={{ marginTop: 20 }}>
                          <div className="section-heading" style={{ fontSize: 14, marginBottom: 8 }}>
                            <Sparkles size={14} style={{ color: 'var(--amber-400)' }} />
                            <span>Complete Skill Profile ({c.skills.length} skills detected)</span>
                          </div>
                          <div className="skill-tags">
                            {c.skills.map((s, i) => (
                              <span key={i} className="skill-tag" style={{ padding: '4px 10px', fontSize: 12 }}>
                                {s}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
