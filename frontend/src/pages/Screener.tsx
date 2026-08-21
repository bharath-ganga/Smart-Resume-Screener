import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Users,
  Zap,
  ChevronDown,
  ChevronUp,
  CheckCircle,
  Eye,
  Download,
  Filter,
  ArrowUpDown,
  Trash2,
  Sparkles,
  Sliders,
  Plus,
  Award,
  AlertCircle
} from 'lucide-react';
import ResumeUploader from '../components/ResumeUploader';
import CandidateDetail from '../components/CandidateDetail';
import {
  getCandidates,
  getJobDescriptions,
  createJobDescription,
  screenCandidates,
  deleteCandidate,
  deleteJob,
  type Candidate,
  type JobDescription,
  type ScreeningResultItem,
  type ScreeningResponse,
} from '../api';

function scoreClass(score: number) {
  if (score >= 7) return 'high';
  if (score >= 5) return 'medium';
  return 'low';
}

function recClass(rec: string) {
  const r = (rec || '').toLowerCase();
  if (r.includes('strongly')) return 'rec-strongly';
  if (r.includes('recommend')) return 'rec-recommend';
  if (r === 'maybe') return 'rec-maybe';
  return 'rec-not';
}

type SortKey = 'score' | 'name' | 'recommendation';

export default function Screener() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs]             = useState<JobDescription[]>([]);
  const [loading, setLoading]       = useState(true);

  // Form state
  const [newJobTitle, setNewJobTitle]     = useState('');
  const [newJobCompany, setNewJobCompany] = useState('');
  const [newJobDesc, setNewJobDesc]       = useState('');
  const [savingJob, setSavingJob]         = useState(false);
  const [showJobForm, setShowJobForm]     = useState(false);

  // Screening state
  const [selectedJobId, setSelectedJobId]               = useState<number | ''>('');
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<Set<number>>(new Set());
  const [threshold, setThreshold]                       = useState(6);
  const [screening, setScreening]                       = useState(false);
  const [results, setResults]                           = useState<ScreeningResponse | null>(null);
  const [screenError, setScreenError]                   = useState('');

  // Results UI state
  const [sortKey, setSortKey]                   = useState<SortKey>('score');
  const [sortAsc, setSortAsc]                   = useState(false);
  const [filterShortlisted, setFilterShortlisted] = useState(false);
  const [detailResult, setDetailResult]         = useState<ScreeningResultItem | null>(null);
  const [showUploader, setShowUploader]         = useState(false);

  useEffect(() => {
    Promise.all([
      getCandidates().then(r => {
        setCandidates(r.data);
        // Default select all candidates
        setSelectedCandidateIds(new Set(r.data.map(c => c.id)));
      }),
      getJobDescriptions().then(r => {
        setJobs(r.data);
        if (r.data.length > 0) setSelectedJobId(r.data[0].id);
      }),
    ]).finally(() => setLoading(false));
  }, []);

  const handleUploaded = (newCandidates: Candidate[]) => {
    setCandidates(prev => {
      const existingIds = new Set(prev.map(c => c.id));
      const fresh = newCandidates.filter(c => !existingIds.has(c.id));
      return [...fresh, ...prev];
    });
    setSelectedCandidateIds(prev => {
      const next = new Set(prev);
      newCandidates.forEach(c => next.add(c.id));
      return next;
    });
    setShowUploader(false);
  };

  const handleSaveJob = async () => {
    if (!newJobTitle.trim() || !newJobDesc.trim()) return;
    setSavingJob(true);
    try {
      const res = await createJobDescription({
        title: newJobTitle.trim(),
        company: newJobCompany.trim() || undefined,
        description: newJobDesc.trim(),
      });
      const saved = res.data;
      setJobs(prev => [saved, ...prev]);
      setSelectedJobId(saved.id);
      setNewJobTitle('');
      setNewJobCompany('');
      setNewJobDesc('');
      setShowJobForm(false);
    } finally {
      setSavingJob(false);
    }
  };

  const toggleCandidate = (id: number) => {
    setSelectedCandidateIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedCandidateIds.size === candidates.length) {
      setSelectedCandidateIds(new Set());
    } else {
      setSelectedCandidateIds(new Set(candidates.map(c => c.id)));
    }
  };

  const handleScreen = async () => {
    if (!selectedJobId || selectedCandidateIds.size === 0) return;
    setScreening(true);
    setScreenError('');
    setResults(null);
    try {
      const res = await screenCandidates({
        job_id: selectedJobId as number,
        candidate_ids: Array.from(selectedCandidateIds),
        threshold,
      });
      setResults(res.data);
    } catch (err: any) {
      setScreenError(err?.response?.data?.detail || 'Screening failed. Please verify your GEMINI_API_KEY.');
    } finally {
      setScreening(false);
    }
  };

  const exportCSV = () => {
    if (!results) return;
    const headers = ['Rank,Candidate Name,Email,Score,Recommendation,Shortlisted,Match %,Strengths,Gaps,Summary'];
    const rows = sortedResults.map((r, i) => [
      i + 1,
      `"${r.candidate_name || r.filename}"`,
      `"${r.candidate_email || ''}"`,
      r.score,
      `"${r.recommendation}"`,
      r.shortlisted ? 'YES' : 'NO',
      `${r.skills_match_percentage ?? ''}%`,
      `"${r.strengths.join('; ')}"`,
      `"${r.gaps.join('; ')}"`,
      `"${(r.summary || '').replace(/"/g, '""')}"`
    ].join(','));

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `screening_results_${selectedJobId}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const selectedJob = jobs.find(j => j.id === selectedJobId);

  const sortedResults = results
    ? [...results.results]
        .filter(r => !filterShortlisted || r.shortlisted)
        .sort((a, b) => {
          let diff = 0;
          if (sortKey === 'score') diff = a.score - b.score;
          else if (sortKey === 'name') diff = (a.candidate_name || '').localeCompare(b.candidate_name || '');
          else if (sortKey === 'recommendation') diff = a.recommendation.localeCompare(b.recommendation);
          return sortAsc ? diff : -diff;
        })
    : [];

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Loading AI Screener…</p>
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h2 className="page-title">
            <Sparkles size={24} style={{ color: 'var(--primary-400)' }} />
            AI Resume Screener &amp; Match Engine
          </h2>
          <p className="page-subtitle">
            Match bulk resumes against specific job descriptions with deep Gemini AI evaluations.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setShowUploader(v => !v)}
          >
            {showUploader ? 'Hide Uploader' : '+ Upload Resumes'}
          </button>
        </div>
      </div>

      {/* Collapsible Resume Uploader Drawer */}
      {showUploader && (
        <div className="card p-6 mb-4" style={{ borderColor: 'rgba(99, 102, 241, 0.4)' }}>
          <div className="flex items-center justify-between mb-3">
            <div className="section-heading" style={{ margin: 0 }}>
              <Zap size={16} style={{ color: 'var(--primary-400)' }} />
              <span>Upload New Resumes (PDF / TXT)</span>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => setShowUploader(false)}
            >
              Close
            </button>
          </div>
          <ResumeUploader onUploaded={handleUploaded} />
        </div>
      )}

      {/* 2-Column Workflow Config */}
      <div className="grid-2 mb-4" style={{ gap: 24 }}>
        {/* Step 1: Target Role */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="section-heading" style={{ margin: 0 }}>
              <Briefcase size={16} style={{ color: 'var(--cyan-400)' }} />
              <span>Step 1: Select Target Role</span>
            </div>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setShowJobForm(v => !v)}
            >
              <Plus size={13} /> {showJobForm ? 'Cancel' : 'New Role'}
            </button>
          </div>

          {showJobForm ? (
            <div style={{ marginTop: 12, padding: 14, background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)' }}>
              <div className="form-group">
                <label className="form-label">Job Title *</label>
                <input
                  className="form-input"
                  placeholder="e.g. Senior Frontend Engineer"
                  value={newJobTitle}
                  onChange={e => setNewJobTitle(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Company (Optional)</label>
                <input
                  className="form-input"
                  placeholder="e.g. Stripe, Acme Corp"
                  value={newJobCompany}
                  onChange={e => setNewJobCompany(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Job Requirements &amp; Description *</label>
                <textarea
                  className="form-textarea"
                  rows={4}
                  placeholder="Paste job description, required skills, experience..."
                  value={newJobDesc}
                  onChange={e => setNewJobDesc(e.target.value)}
                />
              </div>
              <button
                className="btn btn-primary btn-sm"
                onClick={handleSaveJob}
                disabled={savingJob || !newJobTitle.trim() || !newJobDesc.trim()}
              >
                {savingJob ? 'Saving…' : 'Save & Select'}
              </button>
            </div>
          ) : (
            <div>
              {jobs.length === 0 ? (
                <div className="text-muted text-sm py-4">
                  No job descriptions available. Click <strong>+ New Role</strong> to create one.
                </div>
              ) : (
                <div className="form-group" style={{ margin: 0 }}>
                  <select
                    className="form-select"
                    value={selectedJobId}
                    onChange={e => setSelectedJobId(Number(e.target.value))}
                  >
                    {jobs.map(j => (
                      <option key={j.id} value={j.id}>
                        {j.title} {j.company ? `(${j.company})` : ''}
                      </option>
                    ))}
                  </select>

                  {selectedJob && (
                    <div
                      style={{
                        marginTop: 12,
                        padding: 12,
                        background: 'var(--bg-tertiary)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: 12.5,
                        color: 'var(--text-secondary)',
                        maxHeight: 110,
                        overflowY: 'auto'
                      }}
                    >
                      <strong style={{ color: '#fff' }}>Role Description:</strong>
                      <p style={{ marginTop: 4, whiteSpace: 'pre-wrap' }}>
                        {selectedJob.description}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step 2 & 3: Candidates & Screening Controls */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="section-heading" style={{ margin: 0 }}>
              <Users size={16} style={{ color: 'var(--emerald-400)' }} />
              <span>Step 2: Candidate Selection ({selectedCandidateIds.size}/{candidates.length})</span>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={selectAll}>
              {selectedCandidateIds.size === candidates.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>

          {candidates.length === 0 ? (
            <div className="text-muted text-sm py-4 text-center">
              No candidates in database. Click <strong>+ Upload Resumes</strong> above.
            </div>
          ) : (
            <div
              style={{
                maxHeight: 140,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                padding: '4px 0',
                marginBottom: 16
              }}
            >
              {candidates.map(c => {
                const isSelected = selectedCandidateIds.has(c.id);
                return (
                  <div
                    key={c.id}
                    onClick={() => toggleCandidate(c.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-sm)',
                      background: isSelected ? 'rgba(99, 102, 241, 0.12)' : 'var(--bg-tertiary)',
                      border: `1px solid ${isSelected ? 'rgba(99, 102, 241, 0.3)' : 'var(--border-subtle)'}`,
                      cursor: 'pointer',
                      transition: 'var(--transition)'
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      style={{ cursor: 'pointer' }}
                    />
                    <span className="font-semibold text-xs text-primary truncate" style={{ flex: 1 }}>
                      {c.name || c.filename}
                    </span>
                    {c.total_experience_years != null && (
                      <span className="text-muted text-xs">
                        {c.total_experience_years}y exp
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Threshold & Action Trigger */}
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 14 }}>
            <div className="flex items-center justify-between mb-2">
              <label className="form-label" style={{ margin: 0 }}>
                <Sliders size={13} />
                Shortlist Threshold: <strong style={{ color: 'var(--emerald-400)' }}>≥ {threshold}/10</strong>
              </label>
              <span className="text-xs text-muted">Configurable criteria</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={threshold}
              onChange={e => setThreshold(Number(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--primary-500)', cursor: 'pointer' }}
            />

            <button
              className="btn btn-primary btn-lg mt-3"
              style={{ width: '100%', fontWeight: 700 }}
              onClick={handleScreen}
              disabled={screening || !selectedJobId || selectedCandidateIds.size === 0}
            >
              {screening ? (
                <>
                  <div className="spinner" style={{ width: 18, height: 18 }} />
                  Gemini AI Evaluating Candidates…
                </>
              ) : (
                <>
                  <Zap size={18} />
                  Run AI Screening Engine ({selectedCandidateIds.size} Candidates)
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {screenError && (
        <div
          className="card p-4 mb-4 flex items-center gap-3"
          style={{ background: 'var(--rose-bg)', borderColor: 'rgba(244, 63, 94, 0.4)' }}
        >
          <AlertCircle size={20} style={{ color: 'var(--rose-400)', flexShrink: 0 }} />
          <span style={{ color: 'var(--rose-400)', fontSize: 14 }}>{screenError}</span>
        </div>
      )}

      {/* Screening Results Leaderboard */}
      {results && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h3 className="section-heading" style={{ margin: 0 }}>
                <Award size={20} style={{ color: 'var(--amber-400)' }} />
                Screening Leaderboard ({sortedResults.length} Evaluated)
              </h3>
              <span className="text-xs text-muted">
                Role: <strong>{results.job_title}</strong> · Shortlisted Threshold: <strong>≥ {results.threshold}/10</strong>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                className={`btn btn-sm ${filterShortlisted ? 'btn-success' : 'btn-secondary'}`}
                onClick={() => setFilterShortlisted(v => !v)}
              >
                <Filter size={13} /> {filterShortlisted ? 'Shortlisted Only' : 'All Candidates'}
              </button>
              <button className="btn btn-outline btn-sm" onClick={exportCSV}>
                <Download size={13} /> Export CSV
              </button>
            </div>
          </div>

          {/* Results Table */}
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th style={{ width: 60 }}>Rank</th>
                  <th>Candidate</th>
                  <th style={{ width: 140 }}>Fit Score</th>
                  <th style={{ width: 160 }}>Recommendation</th>
                  <th>Executive AI Assessment</th>
                  <th style={{ width: 110, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {sortedResults.map((r, idx) => (
                  <tr key={r.candidate_id}>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          width: 26,
                          height: 26,
                          borderRadius: '50%',
                          fontSize: 12,
                          fontWeight: 800,
                          background: idx === 0 ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                          color: idx === 0 ? 'var(--amber-400)' : 'var(--text-secondary)',
                          border: `1px solid ${idx === 0 ? 'rgba(245, 158, 11, 0.4)' : 'var(--border-subtle)'}`
                        }}
                      >
                        #{idx + 1}
                      </span>
                    </td>
                    <td>
                      <div className="font-semibold text-primary" style={{ fontSize: 14 }}>
                        {r.candidate_name || r.filename}
                      </div>
                      {r.candidate_email && (
                        <div className="text-xs text-muted">{r.candidate_email}</div>
                      )}
                    </td>
                    <td>
                      <span className={`score-badge-pill ${scoreClass(r.score)}`}>
                        {r.score} <span style={{ fontSize: 11, opacity: 0.7 }}>/ 10</span>
                      </span>
                    </td>
                    <td>
                      <span className={`rec-tag ${recClass(r.recommendation)}`}>
                        {r.recommendation}
                      </span>
                    </td>
                    <td>
                      <div className="text-xs text-secondary truncate" style={{ maxWidth: 380 }}>
                        {r.summary}
                      </div>
                      {r.strengths.length > 0 && (
                        <div className="flex gap-1 mt-1">
                          {r.strengths.slice(0, 2).map((s, i) => (
                            <span key={i} className="badge badge-emerald" style={{ fontSize: '10px' }}>
                              ✓ {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => setDetailResult(r)}
                      >
                        <Eye size={13} /> Dossier
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Candidate Detail Modal */}
      {detailResult && (
        <CandidateDetail
          result={detailResult}
          candidate={candidates.find(c => c.id === detailResult.candidate_id)}
          onClose={() => setDetailResult(null)}
        />
      )}
    </div>
  );
}
