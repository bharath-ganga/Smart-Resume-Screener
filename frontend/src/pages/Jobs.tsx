import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Trash2,
  Plus,
  ChevronDown,
  ChevronUp,
  Zap,
  Building2,
  Calendar,
  Sparkles,
  FileCode2
} from 'lucide-react';
import {
  getJobDescriptions,
  deleteJob,
  createJobDescription,
  type JobDescription
} from '../api';

const PRESET_TEMPLATES = [
  {
    title: 'Full Stack Engineer',
    company: 'TechCorp Labs',
    desc: 'Requirements:\n- 3+ years of experience with React, TypeScript, Node.js, and Python.\n- Solid understanding of REST APIs, PostgreSQL/SQLite, and cloud deployment (AWS/GCP).\n- Experience with CI/CD and unit testing frameworks.'
  },
  {
    title: 'AI / Machine Learning Engineer',
    company: 'Neural Labs',
    desc: 'Requirements:\n- Strong background in Python, PyTorch/TensorFlow, and LLM integrations (OpenAI/Gemini).\n- Experience with NLP, vector embeddings, LangChain/LlamaIndex, and model evaluation.\n- Degree in Computer Science, Data Science, or related engineering discipline.'
  },
  {
    title: 'DevOps & Cloud Architect',
    company: 'Enterprise Cloud',
    desc: 'Requirements:\n- 4+ years in Kubernetes, Docker, Terraform, and AWS/Azure architecture.\n- Linux administration, observability (Prometheus/Grafana), and secure cloud infrastructure.'
  }
];

export default function Jobs() {
  const navigate = useNavigate();
  const [jobs, setJobs]         = useState<JobDescription[]>([]);
  const [loading, setLoading]   = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);

  const [newTitle, setNewTitle]     = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newDesc, setNewDesc]       = useState('');
  const [saving, setSaving]         = useState(false);
  const [showForm, setShowForm]     = useState(false);

  useEffect(() => {
    getJobDescriptions()
      .then(r => setJobs(r.data))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this job description?')) return;
    await deleteJob(id);
    setJobs(prev => prev.filter(j => j.id !== id));
  };

  const handleCreate = async () => {
    if (!newTitle.trim() || !newDesc.trim()) return;
    setSaving(true);
    try {
      const res = await createJobDescription({
        title: newTitle.trim(),
        company: newCompany.trim() || undefined,
        description: newDesc.trim()
      });
      setJobs(prev => [res.data, ...prev]);
      setNewTitle('');
      setNewCompany('');
      setNewDesc('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  const applyTemplate = (t: typeof PRESET_TEMPLATES[0]) => {
    setNewTitle(t.title);
    setNewCompany(t.company);
    setNewDesc(t.desc);
    setShowForm(true);
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Loading job descriptions…</p>
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2 className="page-title">
            <Briefcase size={24} style={{ color: 'var(--cyan-400)' }} />
            Job Openings &amp; Role Profiles
          </h2>
          <p className="page-subtitle">
            Manage target roles and criteria used by Gemini AI to evaluate candidate fit.
          </p>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => setShowForm(v => !v)}
        >
          <Plus size={16} /> {showForm ? 'Cancel' : 'Create Role'}
        </button>
      </div>

      {/* Create Job Form Modal/Card */}
      {showForm && (
        <div className="card p-6 mb-4" style={{ borderColor: 'rgba(99, 102, 241, 0.4)' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="section-heading" style={{ margin: 0 }}>
              <Sparkles size={16} style={{ color: 'var(--primary-400)' }} />
              <span>Define New Target Role</span>
            </div>

            {/* Presets */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">Quick Presets:</span>
              {PRESET_TEMPLATES.map((tpl, i) => (
                <button
                  key={i}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '11px', padding: '4px 8px' }}
                  onClick={() => applyTemplate(tpl)}
                >
                  {tpl.title}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-2" style={{ gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Job Title *</label>
              <input
                className="form-input"
                placeholder="e.g. Principal AI Software Engineer"
                value={newTitle}
                onChange={e => setNewTitle(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Company / Department (Optional)</label>
              <input
                className="form-input"
                placeholder="e.g. Acme AI Innovations"
                value={newCompany}
                onChange={e => setNewCompany(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Full Job Description &amp; Requirements *</label>
            <textarea
              className="form-textarea"
              style={{ minHeight: 180 }}
              placeholder="Paste responsibilities, must-have skills, years of experience, credentials..."
              value={newDesc}
              onChange={e => setNewDesc(e.target.value)}
            />
          </div>

          <div className="flex gap-2">
            <button
              className="btn btn-primary"
              onClick={handleCreate}
              disabled={saving || !newTitle.trim() || !newDesc.trim()}
            >
              {saving ? (
                <>
                  <div className="spinner" style={{ width: 16, height: 16 }} /> Saving…
                </>
              ) : (
                <>
                  <Plus size={16} /> Save Job Profile
                </>
              )}
            </button>
            <button className="btn btn-secondary" onClick={() => setShowForm(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Jobs List */}
      {jobs.length === 0 ? (
        <div className="empty-state card">
          <Briefcase size={48} />
          <h3>No Job Descriptions Added Yet</h3>
          <p>Create your first job profile or pick a preset template above to get started</p>
          <button className="btn btn-primary btn-sm mt-3" onClick={() => setShowForm(true)}>
            <Plus size={14} /> Create First Job
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {jobs.map(j => {
            const isExpanded = expanded === j.id;
            return (
              <div
                key={j.id}
                className="card"
                style={{
                  borderColor: isExpanded ? 'rgba(6, 182, 212, 0.4)' : undefined,
                  transition: 'var(--transition)'
                }}
              >
                <div className="p-6">
                  <div
                    className="flex items-center justify-between"
                    style={{ cursor: 'pointer', flexWrap: 'wrap', gap: 12 }}
                    onClick={() => setExpanded(isExpanded ? null : j.id)}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 style={{ fontSize: 17, fontWeight: 700, color: '#fff' }}>
                          {j.title}
                        </h3>
                        <span className="badge badge-cyan" style={{ fontSize: '11px' }}>
                          Active Role
                        </span>
                      </div>

                      <div className="flex items-center gap-4 mt-1.5 text-xs text-muted">
                        {j.company && (
                          <div className="flex items-center gap-1">
                            <Building2 size={13} style={{ color: 'var(--primary-400)' }} />
                            <span>{j.company}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <Calendar size={13} />
                          <span>{new Date(j.created_at || '').toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => navigate('/screener')}
                      >
                        <Zap size={13} /> Screen Resumes
                      </button>

                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(j.id)}
                        title="Delete job description"
                      >
                        <Trash2 size={14} />
                      </button>

                      <div
                        style={{ color: 'var(--text-muted)', marginLeft: 6, cursor: 'pointer' }}
                        onClick={() => setExpanded(isExpanded ? null : j.id)}
                      >
                        {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Description View */}
                  {isExpanded && (
                    <div
                      style={{
                        marginTop: 20,
                        paddingTop: 18,
                        borderTop: '1px solid var(--border-subtle)',
                        animation: 'fadeIn 0.2s ease-out'
                      }}
                    >
                      <div className="section-heading" style={{ fontSize: 13, color: 'var(--cyan-400)' }}>
                        <FileCode2 size={14} />
                        <span>Job Description Specifications</span>
                      </div>
                      <pre
                        style={{
                          whiteSpace: 'pre-wrap',
                          fontFamily: 'inherit',
                          fontSize: 13.5,
                          color: 'var(--text-secondary)',
                          lineHeight: 1.7,
                          background: 'var(--bg-tertiary)',
                          padding: 16,
                          borderRadius: 'var(--radius-sm)'
                        }}
                      >
                        {j.description}
                      </pre>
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
