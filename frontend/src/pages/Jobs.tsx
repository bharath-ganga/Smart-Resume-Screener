import React, { useEffect, useState } from 'react';
import { Briefcase, Trash2, Plus, ChevronDown, ChevronUp } from 'lucide-react';
import { getJobDescriptions, deleteJob, createJobDescription, type JobDescription } from '../api';

export default function Jobs() {
  const [jobs, setJobs] = useState<JobDescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);

  const [newTitle, setNewTitle]     = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newDesc, setNewDesc]       = useState('');
  const [saving, setSaving]         = useState(false);
  const [showForm, setShowForm]     = useState(false);

  useEffect(() => {
    getJobDescriptions().then(r => setJobs(r.data)).finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: number) => {
    await deleteJob(id);
    setJobs(prev => prev.filter(j => j.id !== id));
  };

  const handleCreate = async () => {
    if (!newTitle.trim() || !newDesc.trim()) return;
    setSaving(true);
    try {
      const res = await createJobDescription({ title: newTitle, company: newCompany || undefined, description: newDesc });
      setJobs(prev => [res.data, ...prev]);
      setNewTitle(''); setNewCompany(''); setNewDesc('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading-screen"><div className="spinner" /><p>Loading…</p></div>;

  return (
    <div>
      <div className="page-header flex items-center justify-between">
        <div>
          <h2>Job Descriptions</h2>
          <p>Manage job descriptions for candidate screening</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(v => !v)}>
          <Plus size={16} /> New Job
        </button>
      </div>

      {showForm && (
        <div className="card p-6 mb-4">
          <div className="section-title" style={{ marginBottom: 16 }}>Create Job Description</div>
          <div className="form-group">
            <label className="form-label">Job Title *</label>
            <input className="form-input" placeholder="e.g. Backend Engineer" value={newTitle} onChange={e => setNewTitle(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Company</label>
            <input className="form-input" placeholder="e.g. Acme Corp" value={newCompany} onChange={e => setNewCompany(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Job Description *</label>
            <textarea className="form-textarea" style={{ minHeight: 180 }} placeholder="Full job description…" value={newDesc} onChange={e => setNewDesc(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <button className="btn btn-primary" onClick={handleCreate} disabled={saving || !newTitle.trim() || !newDesc.trim()}>
              {saving ? <><div className="spinner" style={{ width: 16, height: 16 }} /> Saving…</> : <><Plus size={16} /> Save</>}
            </button>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {jobs.length === 0 ? (
        <div className="empty-state card">
          <Briefcase size={48} />
          <h3>No job descriptions yet</h3>
          <p>Create one above or use the Screener tab</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {jobs.map(j => (
            <div key={j.id} className="card p-6">
              <div
                className="flex items-center justify-between"
                style={{ cursor: 'pointer' }}
                onClick={() => setExpanded(expanded === j.id ? null : j.id)}
              >
                <div>
                  <div className="font-bold" style={{ fontSize: 16 }}>{j.title}</div>
                  {j.company && <div className="text-muted text-sm mt-1">{j.company}</div>}
                  <div className="text-xs text-muted mt-1">{new Date(j.created_at || '').toLocaleDateString()}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="btn btn-danger btn-sm" onClick={e => { e.stopPropagation(); handleDelete(j.id); }}>
                    <Trash2 size={14} />
                  </button>
                  {expanded === j.id ? <ChevronUp size={18} color="var(--text-muted)" /> : <ChevronDown size={18} color="var(--text-muted)" />}
                </div>
              </div>
              {expanded === j.id && (
                <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                  <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
                    {j.description}
                  </pre>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
