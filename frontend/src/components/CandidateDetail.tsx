import React from 'react';
import { X, CheckCircle, XCircle, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';
import type { ScreeningResultItem, Candidate } from '../api';

interface Props {
  result: ScreeningResultItem;
  candidate?: Candidate;
  onClose: () => void;
}

function ScoreRing({ score }: { score: number }) {
  const radius = 44;
  const circ = 2 * Math.PI * radius;
  const fill = (score / 10) * circ;
  const color = score >= 7 ? 'var(--emerald-400)' : score >= 5 ? 'var(--amber-400)' : 'var(--rose-400)';

  return (
    <div style={{ position: 'relative', width: 120, height: 120 }}>
      <svg width="120" height="120" viewBox="0 0 120 120" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
        <circle
          cx="60" cy="60" r={radius} fill="none"
          stroke={color} strokeWidth="10"
          strokeDasharray={`${fill} ${circ}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.8s ease' }}
        />
      </svg>
      <div style={{
        position: 'absolute', inset: 0,
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
      }}>
        <div style={{ fontSize: 28, fontWeight: 800, color }}>{score}</div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>/ 10</div>
      </div>
    </div>
  );
}

function recClass(rec: string) {
  if (rec.toLowerCase().includes('strongly')) return 'rec-strongly';
  if (rec.toLowerCase().includes('recommend')) return 'rec-recommend';
  if (rec.toLowerCase() === 'maybe') return 'rec-maybe';
  return 'rec-not';
}

export default function CandidateDetail({ result, candidate, onClose }: Props) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700 }}>
              {result.candidate_name || result.filename}
            </h2>
            {result.candidate_email && (
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>
                {result.candidate_email}
              </div>
            )}
          </div>
          <button className="modal-close" onClick={onClose}><X size={20} /></button>
        </div>

        <div className="modal-body">
          {/* Score + Recommendation */}
          <div className="flex items-center gap-4 mb-4" style={{
            padding: 20, borderRadius: 'var(--radius-md)',
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid var(--border)'
          }}>
            <ScoreRing score={result.score} />
            <div style={{ flex: 1 }}>
              <div className="flex items-center gap-2 mb-2">
                <span className={`rec-tag ${recClass(result.recommendation)}`} style={{ fontSize: 13 }}>
                  {result.recommendation}
                </span>
                {result.shortlisted && (
                  <span className="rec-tag rec-strongly" style={{ fontSize: 12 }}>
                    <CheckCircle size={11} /> Shortlisted
                  </span>
                )}
              </div>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {result.summary}
              </p>
              {result.skills_match_percentage != null && (
                <div className="mt-2">
                  <div className="flex justify-between text-xs text-muted mb-1">
                    <span>Skills Match</span>
                    <span>{result.skills_match_percentage}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${result.skills_match_percentage}%` }} />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Strengths & Gaps */}
          <div className="grid-2 mb-4">
            <div>
              <div className="section-title text-sm"><TrendingUp size={14} />Strengths</div>
              {result.strengths.length > 0 ? (
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {result.strengths.map((s, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13 }}>
                      <CheckCircle size={14} style={{ color: 'var(--emerald-400)', marginTop: 2, flexShrink: 0 }} />
                      {s}
                    </li>
                  ))}
                </ul>
              ) : <p className="text-muted text-sm">None identified</p>}
            </div>
            <div>
              <div className="section-title text-sm"><TrendingDown size={14} />Gaps</div>
              {result.gaps.length > 0 ? (
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {result.gaps.map((g, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13 }}>
                      <XCircle size={14} style={{ color: 'var(--rose-400)', marginTop: 2, flexShrink: 0 }} />
                      {g}
                    </li>
                  ))}
                </ul>
              ) : <p className="text-muted text-sm">No significant gaps</p>}
            </div>
          </div>

          {/* Skills from resume */}
          {candidate?.skills && candidate.skills.length > 0 && (
            <div>
              <div className="section-title text-sm">Skills on Resume</div>
              <div className="skill-tags">
                {candidate.skills.map((s, i) => (
                  <span key={i} className="skill-tag">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Experience */}
          {candidate?.parsed_data?.experience && candidate.parsed_data.experience.length > 0 && (
            <div className="mt-4">
              <div className="section-title text-sm">Experience</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {candidate.parsed_data.experience.slice(0, 3).map((exp, i) => (
                  <div key={i} style={{ padding: '12px 14px', background: 'rgba(255,255,255,0.03)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                    <div className="font-semibold" style={{ fontSize: 14 }}>{exp.role || 'Role'}</div>
                    <div className="text-muted text-xs mt-1">{exp.company} {exp.duration ? `· ${exp.duration}` : ''}</div>
                    {exp.description && <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6 }}>{exp.description}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
