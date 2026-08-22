import axios from 'axios';

// Dynamically use Vercel / Production backend URL if set, otherwise fallback to local backend
const API_BASE = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 120000, // 2 min for Gemini calls
});

// ── Types ──────────────────────────────────────────────────────────────────────

export interface ExperienceEntry {
  company?: string;
  role?: string;
  duration?: string;
  description?: string;
}

export interface EducationEntry {
  degree?: string;
  institution?: string;
  year?: string;
}

export interface ParsedResumeData {
  name?: string;
  email?: string;
  phone?: string;
  skills: string[];
  experience: ExperienceEntry[];
  education: EducationEntry[];
  total_experience_years?: number;
}

export interface Candidate {
  id: number;
  filename: string;
  name?: string;
  email?: string;
  phone?: string;
  skills: string[];
  total_experience_years?: number;
  parsed_data?: ParsedResumeData;
  uploaded_at?: string;
}

export interface JobDescription {
  id: number;
  title: string;
  company?: string;
  description: string;
  created_at?: string;
}

export interface ScreeningResultItem {
  candidate_id: number;
  candidate_name?: string;
  candidate_email?: string;
  filename: string;
  score: number;
  summary: string;
  strengths: string[];
  gaps: string[];
  skills_match_percentage?: number;
  recommendation: string;
  shortlisted: boolean;
}

export interface ScreeningResponse {
  job_id: number;
  job_title: string;
  total_screened: number;
  shortlisted_count: number;
  threshold: number;
  results: ScreeningResultItem[];
}

export interface DashboardStats {
  total_candidates: number;
  total_jobs: number;
  total_screenings: number;
  shortlisted_total: number;
  avg_score?: number;
}

// ── API calls ──────────────────────────────────────────────────────────────────

export const uploadResume = (file: File) => {
  const form = new FormData();
  form.append('file', file);
  return api.post<Candidate>('/api/upload-resume', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const getCandidates = () => api.get<Candidate[]>('/api/candidates');
export const getCandidate  = (id: number) => api.get<Candidate>(`/api/candidate/${id}`);
export const deleteCandidate = (id: number) => api.delete(`/api/candidate/${id}`);

export const createJobDescription = (data: { title: string; company?: string; description: string }) =>
  api.post<JobDescription>('/api/job-description', data);

export const getJobDescriptions = () => api.get<JobDescription[]>('/api/job-descriptions');
export const getJobDescription  = (id: number) => api.get<JobDescription>(`/api/job-description/${id}`);
export const deleteJob = (id: number) => api.delete(`/api/job-description/${id}`);

export const screenCandidates = (data: {
  job_id: number;
  candidate_ids: number[];
  threshold?: number;
}) => api.post<ScreeningResponse>('/api/screen', data);

export const getStats = () => api.get<DashboardStats>('/api/stats');
