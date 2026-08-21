import React from 'react';
import {
  X,
  CheckCircle,
  XCircle,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Briefcase,
  GraduationCap,
  Mail,
  FileText
} from 'lucide-react';
import type { ScreeningResultItem, Candidate } from '../api';

interface Props {
  result: ScreeningResultItem;
  candidate?: Candidate;
  onClose: () => void;
}

function ScoreRing({ score }: { score: number }) {
  const radius = 46;
  const circ = 2 * Math.PI * radius;
  const fill = (score / 10) * circ;
  const color = score >= 7 ? '#34d399' : score >= 5 ? '#fbbf24' : '#fb7185';

  return (
    <div style={{ position: 'relative', width: 120, height: 120, flexShrink: 0 }}>
      <svg width="120" height="120" viewBox="0 0 120 120" style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.08)"
          strokeWidth="10"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeDasharray={`${fill} ${circ}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.8s cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        <div style={{ fontSize: 30, fontWeight: 800, color, letterSpacing: -0.5, lineHeight: 1 }}>
          {score}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, marginTop: 2 }}>
          OUT OF 10
        </div>
      </div>
    </div>
  );
}

function recClass(rec: string) {
  const r = (rec || '').toLowerCase();
  if (r.includes('strongly')) return 'rec-strongly';
  if (r.includes('recommend')) return 'rec-recommend';
  if (r === 'maybe') return 'rec-maybe';
  return 'rec-not';
}

export default function CandidateDetail({ result, candidate, onClose }: Props) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="modal-header">
          <div>
            <div className="flex items-center gap-2">
              <h2 style={{ fontSize: 20, fontWeight: 800, color: '#fff' }}>
                {result.candidate_name || result.filename}
              </h2>
              {result.shortlisted && (
                <span className="badge badge-emerald">
                  <CheckCircle size={11} /> Shortlisted
                </span>
              )}
            </div>
            {result.candidate_email && (
              <div className="flex items-center gap-1.5 text-xs text-muted mt-1">
                <Mail size={12} />
                <span>{result.candidate_email}</span>
              </div>
            )}
          </div>

          <button className="modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="modal-body">
          {/* Score & Recommendation Banner */}
          <div
            className="flex items-center gap-6 mb-4"
            style={{
              padding: 22,
              borderRadius: 'var(--radius-lg)',
              background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.12), rgba(6, 182, 212, 0.08))',
              border: '1px solid rgba(99, 102, 241, 0.25)',
            }}
          >
            <ScoreRing score={result.score} />

            <div style={{ flex: 1 }}>
              <div className="flex items-center gap-2 mb-2">
                <span className={`rec-tag ${recClass(result.recommendation)}`}>
                  {result.recommendation}
                </span>
                {result.skills_match_percentage != null && (
                  <span className="badge badge-cyan">
                    {result.skills_match_percentage}% Skills Match
                  </span>
                )}
              </div>

              <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {result.summary}
              </p>

              {result.skills_match_percentage != null && (
                <div className="mt-3">
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${result.skills_match_percentage}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Strengths & Gaps Comparison */}
          <div className="grid-2 mb-4" style={{ gap: 16 }}>
            {/* Strengths */}
            <div
              style={{
                padding: 16,
                borderRadius: 'var(--radius-md)',
                background: 'rgba(16, 185, 129, 0.06)',
                border: '1px solid rgba(16, 185, 129, 0.2)'
              }}
            >
              <div className="section-heading" style={{ fontSize: 13.5, color: 'var(--emerald-400)', marginBottom: 12 }}>
                <TrendingUp size={15} />
                <span>Identified Strengths</span>
              </div>
              {result.strengths && result.strengths.length > 0 ? (
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {result.strengths.map((s, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      <CheckCircle size={14} style={{ color: 'var(--emerald-400)', marginTop: 2, flexShrink: 0 }} />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted text-xs">No specific strengths highlighted.</p>
              )}
            </div>

            {/* Gaps */}
            <div
              style={{
                padding: 16,
                borderRadius: 'var(--radius-md)',
                background: 'rgba(244, 63, 94, 0.06)',
                border: '1px solid rgba(244, 63, 94, 0.2)'
              }}
            >
              <div className="section-heading" style={{ fontSize: 13.5, color: 'var(--rose-400)', marginBottom: 12 }}>
                <TrendingDown size={15} />
                <span>Identified Gaps &amp; Risks</span>
              </div>
              {result.gaps && result.gaps.length > 0 ? (
                <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {result.gaps.map((g, i) => (
                    <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      <XCircle size={14} style={{ color: 'var(--rose-400)', marginTop: 2, flexShrink: 0 }} />
                      <span>{g}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted text-xs">No major gaps identified.</p>
              )}
            </div>
          </div>

          {/* Candidate Skills */}
          {candidate?.skills && candidate.skills.length > 0 && (
            <div className="mb-4">
              <div className="section-heading" style={{ fontSize: 13.5, marginBottom: 10 }}>
                <Sparkles size={14} style={{ color: 'var(--primary-400)' }} />
                <span>Resume Skills</span>
              </div>
              <div className="skill-tags">
                {candidate.skills.map((s, i) => (
                  <span key={i} className="skill-tag">{s}</span>
                ))}
              </div>
            </div>
          )}

          {/* Experience History */}
          {candidate?.parsed_data?.experience && candidate.parsed_data.experience.length > 0 && (
            <div>
              <div className="section-heading" style={{ fontSize: 13.5, marginBottom: 10 }}>
                <Briefcase size={14} style={{ color: 'var(--cyan-400)' }} />
                <span>Experience Timeline</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {candidate.parsed_data.experience.map((exp, i) => (
                  <div
                    key={i}
                    style={{
                      padding: 12,
                      background: 'var(--bg-tertiary)',
                      borderRadius: 'var(--radius-sm)',
                      borderLeft: '3px solid var(--primary-500)'
                    }}
                  >
                    <div className="font-semibold text-sm text-primary">
                      {exp.role || 'Role'}
                    </div>
                    <div className="text-xs text-muted mt-0.5">
                      {exp.company} {exp.duration ? `· ${exp.duration}` : ''}
                    </div>
                    {exp.description && (
                      <p className="text-xs text-secondary mt-1.5" style={{ lineHeight: 1.5 }}>
                        {exp.description}
                      </p>
                    )}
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
