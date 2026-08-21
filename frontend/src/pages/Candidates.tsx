import React, { useEffect, useState } from 'react';
import { Users, Mail, Phone, Briefcase, GraduationCap, Trash2, Search } from 'lucide-react';
import { getCandidates, deleteCandidate, type Candidate } from '../api';

export default function Candidates() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);

  useEffect(() => {
    getCandidates()
      .then(r => setCandidates(r.data))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: number) => {
    await deleteCandidate(id);
    setCandidates(prev => prev.filter(c => c.id !== id));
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

  if (loading) return <div className="loading-screen"><div className="spinner" /><p>Loading candidates…</p></div>;

  return (
    <div>
      <div className="page-header">
        <h2>Candidate Database</h2>
        <p>All uploaded and parsed resumes — {candidates.length} total</p>
      </div>

      {/* Search */}
      <div style={{ position: 'relative', marginBottom: 24, maxWidth: 400 }}>
        <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input
          className="form-input"
          style={{ paddingLeft: 36 }}
          placeholder="Search by name, email, or skill…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state card">
          <Users size={48} />
          <h3>{search ? 'No matches found' : 'No candidates yet'}</h3>
          <p>{search ? 'Try a different search term' : 'Upload resumes from the Screener tab'}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map(c => (
            <div key={c.id} className="card p-6" style={{ cursor: 'pointer' }} onClick={() => setExpanded(expanded === c.id ? null : c.id)}>
              <div className="flex items-center gap-4">
                {/* Avatar */}
                <div style={{
                  width: 48, height: 48, borderRadius: '50%',
                  background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(6,182,212,0.2))',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 18, fontWeight: 800, color: 'var(--purple-400)', flexShrink: 0
                }}>
                  {(c.name || c.filename)?.[0]?.toUpperCase() || '?'}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="font-semibold" style={{ fontSize: 16 }}>{c.name || c.filename}</div>
                  <div className="flex gap-3 mt-1" style={{ flexWrap: 'wrap' }}>
                    {c.email && (
                      <div className="flex items-center gap-1 text-xs text-muted">
                        <Mail size={12} />{c.email}
                      </div>
                    )}
                    {c.phone && (
                      <div className="flex items-center gap-1 text-xs text-muted">
                        <Phone size={12} />{c.phone}
                      </div>
                    )}
                    {c.total_experience_years != null && (
                      <div className="flex items-center gap-1 text-xs text-muted">
                        <Briefcase size={12} />{c.total_experience_years} years exp.
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="skill-tags" style={{ maxWidth: 240 }}>
                    {c.skills.slice(0, 4).map((s, i) => <span key={i} className="skill-tag">{s}</span>)}
                    {c.skills.length > 4 && <span className="skill-tag">+{c.skills.length - 4}</span>}
                  </div>
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={e => { e.stopPropagation(); handleDelete(c.id); }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {/* Expanded Detail */}
              {expanded === c.id && c.parsed_data && (
                <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
                  <div className="grid-2" style={{ gap: 20 }}>
                    {/* Experience */}
                    {c.parsed_data.experience.length > 0 && (
                      <div>
                        <div className="section-title text-sm"><Briefcase size={13} />Experience</div>
                        {c.parsed_data.experience.slice(0, 3).map((exp, i) => (
                          <div key={i} style={{ marginBottom: 12, paddingLeft: 12, borderLeft: '2px solid var(--purple-600)' }}>
                            <div className="font-semibold" style={{ fontSize: 13 }}>{exp.role || 'Role'}</div>
                            <div className="text-xs text-muted">{exp.company} {exp.duration ? `· ${exp.duration}` : ''}</div>
                          </div>
                        ))}
                      </div>
                    )}
                    {/* Education */}
                    {c.parsed_data.education.length > 0 && (
                      <div>
                        <div className="section-title text-sm"><GraduationCap size={13} />Education</div>
                        {c.parsed_data.education.slice(0, 3).map((edu, i) => (
                          <div key={i} style={{ marginBottom: 12, paddingLeft: 12, borderLeft: '2px solid var(--cyan-500)' }}>
                            <div className="font-semibold" style={{ fontSize: 13 }}>{edu.degree || 'Degree'}</div>
                            <div className="text-xs text-muted">{edu.institution} {edu.year ? `· ${edu.year}` : ''}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  {/* All Skills */}
                  {c.skills.length > 0 && (
                    <div style={{ marginTop: 12 }}>
                      <div className="section-title text-sm" style={{ marginBottom: 8 }}>All Skills</div>
                      <div className="skill-tags">
                        {c.skills.map((s, i) => <span key={i} className="skill-tag">{s}</span>)}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
