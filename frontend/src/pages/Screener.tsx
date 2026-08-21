import React, { useEffect, useState } from 'react';
import {
  Briefcase, Users, Zap, ChevronDown, ChevronUp,
  CheckCircle, Eye, Download, Filter, ArrowUpDown, Trash2
} from 'lucide-react';
import ResumeUploader from '../components/ResumeUploader';
import CandidateDetail from '../components/CandidateDetail';
import {
  getCandidates, getJobDescriptions, createJobDescription,
  screenCandidates, deleteCandidate, deleteJob,
  type Candidate, type JobDescription, type ScreeningResultItem, type ScreeningResponse,
} from '../api';

/* ── helpers ──────────────────────────────────────────────────────────────── */

function scoreClass(score: number) {
  if (score >= 7) return 'score-high';
  if (score >= 5) return 'score-medium';
  return 'score-low';
}

function recClass(rec: string) {
  const r = rec.toLowerCase();
  if (r.includes('strongly')) return 'rec-strongly';
  if (r.includes('recommend')) return 'rec-recommend';
  if (r === 'maybe') return 'rec-maybe';
  return 'rec-not';
}

type SortKey = 'score' | 'name' | 'recommendation';

/* ─────────────────────────────────────────────────────────────────────────── */

export default function Screener() {
  /* ── data state ── */
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobs, setJobs]             = useState<JobDescription[]>([]);
  const [loading, setLoading]       = useState(true);

  /* ── form state ── */
  const [newJobTitle, setNewJobTitle]     = useState('');
  const [newJobCompany, setNewJobCompany] = useState('');
  const [newJobDesc, setNewJobDesc]       = useState('');
  const [savingJob, setSavingJob]         = useState(false);
  const [jobSaved, setJobSaved]           = useState<JobDescription | null>(null);

  /* ── screening state ── */
  const [selectedJobId, setSelectedJobId]         = useState<number | ''>('');
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<Set<number>>(new Set());
  const [threshold, setThreshold]                 = useState(6);
  const [screening, setScreening]                 = useState(false);
  const [results, setResults]                     = useState<ScreeningResponse | null>(null);
  const [screenError, setScreenError]             = useState('');

  /* ── results UI state ── */
  const [sortKey, setSortKey]       = useState<SortKey>('score');
  const [sortAsc, setSortAsc]       = useState(false);
  const [filterShortlisted, setFilterShortlisted] = useState(false);
  const [detailResult, setDetailResult]           = useState<ScreeningResultItem | null>(null);

  /* ── section collapse state ── */
  const [showUploader, setShowUploader] = useState(true);
  const [showJobForm, setShowJobForm]   = useState(true);

  /* ── load data ── */
  useEffect(() => {
    Promise.all([
      getCandidates().then(r => setCandidates(r.data)),
      getJobDescriptions().then(r => setJobs(r.data)),
    ]).finally(() => setLoading(false));
  }, []);

  /* ── handlers ── */

  const handleUploaded = (newCandidates: Candidate[]) => {
    setCandidates(prev => {
      const existingIds = new Set(prev.map(c => c.id));
      const fresh = newCandidates.filter(c => !existingIds.has(c.id));
      return [...fresh, ...prev];
    });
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
      setJobSaved(saved);
      setSelectedJobId(saved.id);
      setNewJobTitle(''); setNewJobCompany(''); setNewJobDesc('');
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
      setScreenError(err?.response?.data?.detail || 'Screening failed. Is your Gemini API key set?');
    } finally {
      setScreening(false);
    }
  };

  const handleDeleteCandidate = async (id: number) => {
    await deleteCandidate(id);
    setCandidates(prev => prev.filter(c => c.id !== id));
    setSelectedCandidateIds(prev => { const n = new Set(prev); n.delete(id); return n; });
  };

  const handleDeleteJob = async (id: number) => {
    await deleteJob(id);
    setJobs(prev => prev.filter(j => j.id !== id));
    if (selectedJobId === id) setSelectedJobId('');
  };

  /* ── sort & filter results ── */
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

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(v => !v);
    else { setSortKey(key); setSortAsc(false); }
  };

  /* ── CSV export ── */
  const exportCSV = () => {
    if (!sortedResults.length) return;
    const headers = ['Rank', 'Name', 'Email', 'File', 'Score', 'Match%', 'Recommendation', 'Shortlisted', 'Summary'];
    const rows = sortedResults.map((r, i) => [
      i + 1, r.candidate_name || '', r.candidate_email || '', r.filename,
      r.score, r.skills_match_percentage ?? '', r.recommendation,
      r.shortlisted ? 'Yes' : 'No', `"${r.summary}"`
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url;
    a.download = `screening-results-${results?.job_title || 'job'}.csv`; a.click();
  };

  /* ── render ── */
  if (loading) {
    return <div className="loading-screen"><div className="spinner" /><p>Loading…</p></div>;
  }

  const detailCandidate = detailResult
    ? candidates.find(c => c.id === detailResult.candidate_id)
    : undefined;

  return (
    <div>
      <div className="page-header">
        <h2>Resume Screener</h2>
        <p>Upload resumes, define a job description, and let Gemini AI rank your candidates</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

        {/* ── Step 1: Upload Resumes ── */}
        <div className="card p-6">
          <div
            className="flex items-center justify-between"
            style={{ marginBottom: showUploader ? 20 : 0, cursor: 'pointer' }}
            onClick={() => setShowUploader(v => !v)}
          >
            <div className="section-title" style={{ margin: 0, fontSize: 16 }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(124,58,237,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--purple-400)', fontSize: 13, fontWeight: 700 }}>1</div>
              Upload Resumes
              <span className="text-muted text-sm" style={{ fontWeight: 400 }}>({candidates.length} loaded)</span>
            </div>
            {showUploader ? <ChevronUp size={18} color="var(--text-muted)" /> : <ChevronDown size={18} color="var(--text-muted)" />}
          </div>

          {showUploader && <ResumeUploader onUploaded={handleUploaded} />}

          {/* Candidate Checklist */}
          {candidates.length > 0 && (
            <div style={{ marginTop: 20 }}>
              <div className="flex items-center justify-between mb-2">
                <div className="text-sm text-muted font-semibold">Select candidates to screen:</div>
                <button className="btn btn-secondary btn-sm" onClick={selectAll}>
                  {selectedCandidateIds.size === candidates.length ? 'Deselect All' : 'Select All'}
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 300, overflowY: 'auto' }}>
                {candidates.map(c => (
                  <label key={c.id} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={selectedCandidateIds.has(c.id)}
                      onChange={() => toggleCandidate(c.id)}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="font-semibold text-sm truncate">{c.name || c.filename}</div>
                      {c.email && <div className="text-xs text-muted">{c.email}</div>}
                    </div>
                    {c.skills.length > 0 && (
                      <div className="skill-tags" style={{ flexShrink: 0, maxWidth: 200 }}>
                        {c.skills.slice(0, 3).map((s, i) => <span key={i} className="skill-tag">{s}</span>)}
                        {c.skills.length > 3 && <span className="skill-tag">+{c.skills.length - 3}</span>}
                      </div>
                    )}
                    <button
                      className="file-item-remove"
                      onClick={e => { e.preventDefault(); handleDeleteCandidate(c.id); }}
                      title="Remove candidate"
                    >
                      <Trash2 size={14} />
                    </button>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Step 2: Job Description ── */}
        <div className="card p-6">
          <div
            className="flex items-center justify-between"
            style={{ marginBottom: showJobForm ? 20 : 0, cursor: 'pointer' }}
            onClick={() => setShowJobForm(v => !v)}
          >
            <div className="section-title" style={{ margin: 0, fontSize: 16 }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(6,182,212,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--cyan-400)', fontSize: 13, fontWeight: 700 }}>2</div>
              Job Description
            </div>
            {showJobForm ? <ChevronUp size={18} color="var(--text-muted)" /> : <ChevronDown size={18} color="var(--text-muted)" />}
          </div>

          {showJobForm && (
            <>
              {/* Create New */}
              <div style={{ marginBottom: 20 }}>
                <div className="form-group">
                  <label className="form-label">Job Title *</label>
                  <input className="form-input" placeholder="e.g. Senior Frontend Developer" value={newJobTitle} onChange={e => setNewJobTitle(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Company Name</label>
                  <input className="form-input" placeholder="e.g. Acme Corp" value={newJobCompany} onChange={e => setNewJobCompany(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Job Description *</label>
                  <textarea
                    className="form-textarea"
                    style={{ minHeight: 160 }}
                    placeholder="Paste the full job description here — requirements, responsibilities, skills needed…"
                    value={newJobDesc}
                    onChange={e => setNewJobDesc(e.target.value)}
                  />
                </div>
                <button
                  className="btn btn-primary"
                  onClick={handleSaveJob}
                  disabled={savingJob || !newJobTitle.trim() || !newJobDesc.trim()}
                >
                  {savingJob ? <><div className="spinner" style={{ width: 16, height: 16 }} /> Saving…</> : <><Briefcase size={16} /> Save Job Description</>}
                </button>
                {jobSaved && (
                  <div className="alert alert-success mt-2">
                    <CheckCircle size={16} /> Saved "{jobSaved.title}" — auto-selected below
                  </div>
                )}
              </div>

              {/* Select Existing */}
              {jobs.length > 0 && (
                <div>
                  <label className="form-label">Or select a saved job description:</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <select
                      className="form-select"
                      value={selectedJobId}
                      onChange={e => setSelectedJobId(e.target.value ? Number(e.target.value) : '')}
                    >
                      <option value="">— Select a job —</option>
                      {jobs.map(j => (
                        <option key={j.id} value={j.id}>{j.title}{j.company ? ` · ${j.company}` : ''}</option>
                      ))}
                    </select>
                    {selectedJobId && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleDeleteJob(Number(selectedJobId))}>
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* ── Step 3: Screen ── */}
        <div className="card p-6">
          <div className="section-title" style={{ fontSize: 16, marginBottom: 20 }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(52,211,153,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--emerald-400)', fontSize: 13, fontWeight: 700 }}>3</div>
            Screen &amp; Score
          </div>

          <div className="flex items-center gap-4 mb-4" style={{ flexWrap: 'wrap' }}>
            <div>
              <label className="form-label">Shortlist Threshold (min score)</label>
              <div className="flex items-center gap-3">
                <input
                  type="range" min={1} max={10} value={threshold}
                  onChange={e => setThreshold(Number(e.target.value))}
                  style={{ width: 140, accentColor: 'var(--purple-500)' }}
                />
                <span style={{
                  width: 32, height: 32, borderRadius: '50%',
                  background: 'rgba(124,58,237,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 800, color: 'var(--purple-400)'
                }}>{threshold}</span>
              </div>
              <div className="text-xs text-muted mt-1">Candidates scoring ≥ {threshold} will be shortlisted</div>
            </div>
          </div>

          {screenError && <div className="alert alert-error"><span>{screenError}</span></div>}

          <button
            className="btn btn-primary"
            style={{ fontSize: 16, padding: '14px 32px' }}
            onClick={handleScreen}
            disabled={screening || !selectedJobId || selectedCandidateIds.size === 0}
          >
            {screening
              ? <><div className="spinner" /> Gemini is scoring {selectedCandidateIds.size} candidate{selectedCandidateIds.size > 1 ? 's' : ''}…</>
              : <><Zap size={18} /> Screen {selectedCandidateIds.size} Candidate{selectedCandidateIds.size !== 1 ? 's' : ''}</>
            }
          </button>

          {!selectedJobId && <div className="text-xs text-muted mt-2">Select a job description above</div>}
          {selectedCandidateIds.size === 0 && <div className="text-xs text-muted mt-1">Select at least one candidate</div>}
        </div>

        {/* ── Results ── */}
        {results && (
          <div className="card p-6">
            {/* Results Header */}
            <div className="flex items-center justify-between mb-4" style={{ flexWrap: 'wrap', gap: 12 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 700 }}>Results: {results.job_title}</h3>
                <div className="text-sm text-muted mt-1">
                  {results.total_screened} screened ·{' '}
                  <span style={{ color: 'var(--emerald-400)', fontWeight: 600 }}>
                    {results.shortlisted_count} shortlisted
                  </span>{' '}
                  (score ≥ {results.threshold})
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  className={`btn btn-secondary btn-sm ${filterShortlisted ? 'active' : ''}`}
                  style={filterShortlisted ? { borderColor: 'var(--emerald-400)', color: 'var(--emerald-400)' } : {}}
                  onClick={() => setFilterShortlisted(v => !v)}
                >
                  <Filter size={14} /> {filterShortlisted ? 'Show All' : 'Shortlisted Only'}
                </button>
                <button className="btn btn-secondary btn-sm" onClick={exportCSV}>
                  <Download size={14} /> Export CSV
                </button>
              </div>
            </div>

            {/* Summary Cards */}
            <div className="stats-grid mb-4" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px,1fr))' }}>
              {[
                { label: 'Strongly Recommend', count: results.results.filter(r => r.recommendation.toLowerCase().includes('strongly')).length, cls: 'emerald' },
                { label: 'Recommend', count: results.results.filter(r => r.recommendation.toLowerCase() === 'recommend').length, cls: 'cyan' },
                { label: 'Maybe', count: results.results.filter(r => r.recommendation.toLowerCase() === 'maybe').length, cls: 'rose' },
                { label: 'Not Recommended', count: results.results.filter(r => r.recommendation.toLowerCase().includes('not')).length, cls: 'rose' },
              ].map(s => (
                <div key={s.label} className={`stat-card ${s.cls}`} style={{ padding: '16px' }}>
                  <div className="stat-value" style={{ fontSize: 28 }}>{s.count}</div>
                  <div className="stat-label" style={{ fontSize: 11 }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Table */}
            <div className="table-wrapper card">
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 60 }}>Rank</th>
                    <th>
                      <button className="flex items-center gap-1" style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 600, fontSize: 12 }} onClick={() => toggleSort('name')}>
                        Candidate <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>Skills</th>
                    <th>
                      <button className="flex items-center gap-1" style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 600, fontSize: 12 }} onClick={() => toggleSort('score')}>
                        Score <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th>Match %</th>
                    <th>
                      <button className="flex items-center gap-1" style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', fontWeight: 600, fontSize: 12 }} onClick={() => toggleSort('recommendation')}>
                        Recommendation <ArrowUpDown size={12} />
                      </button>
                    </th>
                    <th style={{ width: 80 }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedResults.map((r, i) => (
                    <tr key={r.candidate_id} className={r.shortlisted ? 'shortlisted-row' : ''}>
                      <td style={{ textAlign: 'center', fontWeight: 700, color: 'var(--text-muted)' }}>{i + 1}</td>
                      <td>
                        <div className="font-semibold" style={{ fontSize: 14 }}>{r.candidate_name || r.filename}</div>
                        {r.candidate_email && <div className="text-xs text-muted">{r.candidate_email}</div>}
                        {r.shortlisted && (
                          <span className="rec-tag rec-strongly mt-1" style={{ fontSize: 11, display: 'inline-flex' }}>
                            <CheckCircle size={10} /> Shortlisted
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="skill-tags">
                          {(candidates.find(c => c.id === r.candidate_id)?.skills || []).slice(0, 3).map((s, j) => (
                            <span key={j} className="skill-tag">{s}</span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div className={`score-badge ${scoreClass(r.score)}`}>{r.score}</div>
                      </td>
                      <td>
                        {r.skills_match_percentage != null && (
                          <div>
                            <div className="text-sm font-semibold">{r.skills_match_percentage}%</div>
                            <div className="progress-bar mt-1" style={{ width: 70 }}>
                              <div className="progress-fill" style={{ width: `${r.skills_match_percentage}%` }} />
                            </div>
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`rec-tag ${recClass(r.recommendation)}`}>{r.recommendation}</span>
                      </td>
                      <td>
                        <button className="btn btn-secondary btn-sm" onClick={() => setDetailResult(r)}>
                          <Eye size={14} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {detailResult && (
        <CandidateDetail
          result={detailResult}
          candidate={detailCandidate}
          onClose={() => setDetailResult(null)}
        />
      )}
    </div>
  );
}
