from pydantic import BaseModel, EmailStr
from typing import Optional, List, Any
from datetime import datetime


# ── Shared sub-models ──────────────────────────────────────────────────────────

class ExperienceEntry(BaseModel):
    company: Optional[str] = None
    role: Optional[str] = None
    duration: Optional[str] = None
    description: Optional[str] = None


class EducationEntry(BaseModel):
    degree: Optional[str] = None
    institution: Optional[str] = None
    year: Optional[str] = None


class ParsedResumeData(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    skills: List[str] = []
    experience: List[ExperienceEntry] = []
    education: List[EducationEntry] = []
    total_experience_years: Optional[float] = None


# ── Candidate models ───────────────────────────────────────────────────────────

class CandidateBase(BaseModel):
    filename: str
    raw_text: Optional[str] = None
    parsed_data: Optional[ParsedResumeData] = None


class CandidateCreate(CandidateBase):
    pass


class CandidateResponse(BaseModel):
    id: int
    filename: str
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    skills: List[str] = []
    total_experience_years: Optional[float] = None
    parsed_data: Optional[Any] = None
    uploaded_at: Optional[str] = None

    class Config:
        from_attributes = True


# ── Job Description models ─────────────────────────────────────────────────────

class JobDescriptionCreate(BaseModel):
    title: str
    company: Optional[str] = None
    description: str


class JobDescriptionResponse(BaseModel):
    id: int
    title: str
    company: Optional[str] = None
    description: str
    created_at: Optional[str] = None

    class Config:
        from_attributes = True


# ── Screening models ───────────────────────────────────────────────────────────

class ScreeningRequest(BaseModel):
    job_id: int
    candidate_ids: List[int]
    threshold: Optional[int] = 6  # minimum score to shortlist


class SkillMatchDetail(BaseModel):
    score: int                      # 1–10
    summary: str
    strengths: List[str] = []
    gaps: List[str] = []
    skills_match_percentage: Optional[int] = None
    recommendation: str             # "Strongly Recommend" | "Recommend" | "Maybe" | "Not Recommended"


class ScreeningResultItem(BaseModel):
    candidate_id: int
    candidate_name: Optional[str] = None
    candidate_email: Optional[str] = None
    filename: str
    score: int
    summary: str
    strengths: List[str] = []
    gaps: List[str] = []
    skills_match_percentage: Optional[int] = None
    recommendation: str
    shortlisted: bool


class ScreeningResponse(BaseModel):
    job_id: int
    job_title: str
    total_screened: int
    shortlisted_count: int
    threshold: int
    results: List[ScreeningResultItem]


class ScreeningHistoryItem(BaseModel):
    id: int
    job_id: int
    candidate_id: int
    candidate_name: Optional[str] = None
    score: int
    recommendation: str
    shortlisted: bool
    screened_at: Optional[str] = None

    class Config:
        from_attributes = True


# ── Stats model ────────────────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_candidates: int
    total_jobs: int
    total_screenings: int
    shortlisted_total: int
    avg_score: Optional[float] = None
