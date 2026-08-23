"""
models/candidate.py — SQLAlchemy model for a screened candidate.

Stores all extracted resume data, LLM analysis results, match scores,
and metadata for one candidate in a screening session.
"""
import json
from datetime import datetime, timezone
from database import db


class Candidate(db.Model):
    __tablename__ = "candidates"

    id = db.Column(db.Integer, primary_key=True)

    # Foreign key to the screening session
    jd_id = db.Column(
        db.Integer, db.ForeignKey("job_descriptions.id"), nullable=False
    )
    job_description = db.relationship("JobDescription", back_populates="candidates")

    # ── Resume metadata ────────────────────────────────────────────────────────
    filename = db.Column(db.String(256), nullable=False)
    extracted_text = db.Column(db.Text, default="")

    # ── Parsed resume fields (stored as JSON strings where appropriate) ────────
    name = db.Column(db.String(256), default="Unknown")
    email = db.Column(db.String(256), default="")
    phone = db.Column(db.String(64), default="")
    skills_json = db.Column(db.Text, default="[]")
    education_json = db.Column(db.Text, default="[]")
    experience_json = db.Column(db.Text, default="[]")
    projects_json = db.Column(db.Text, default="[]")

    # ── Match / scoring ────────────────────────────────────────────────────────
    overall_score = db.Column(db.Float, default=0.0)          # 0–100

    # Component scores (each 0–100)
    skills_score = db.Column(db.Float, default=0.0)
    experience_score = db.Column(db.Float, default=0.0)
    projects_score = db.Column(db.Float, default=0.0)
    education_score = db.Column(db.Float, default=0.0)
    semantic_score = db.Column(db.Float, default=0.0)

    matched_skills_json = db.Column(db.Text, default="[]")
    missing_skills_json = db.Column(db.Text, default="[]")
    strengths_json = db.Column(db.Text, default="[]")
    weaknesses_json = db.Column(db.Text, default="[]")

    # ── LLM output ─────────────────────────────────────────────────────────────
    recommendation = db.Column(db.String(64), default="")      # Shortlisted / Review / Not Recommended
    justification = db.Column(db.Text, default="")

    # ── Status ─────────────────────────────────────────────────────────────────
    status = db.Column(db.String(32), default="pending")       # pending / analyzed / error
    error_message = db.Column(db.Text, default="")

    created_at = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )

    # ── JSON convenience properties ────────────────────────────────────────────

    def _json_get(self, attr: str) -> list:
        try:
            return json.loads(getattr(self, attr) or "[]")
        except (json.JSONDecodeError, TypeError):
            return []

    def _json_set(self, attr: str, value):
        setattr(self, attr, json.dumps(value if value is not None else []))

    @property
    def skills(self) -> list:
        return self._json_get("skills_json")

    @skills.setter
    def skills(self, v):
        self._json_set("skills_json", v)

    @property
    def education(self) -> list:
        return self._json_get("education_json")

    @education.setter
    def education(self, v):
        self._json_set("education_json", v)

    @property
    def experience(self) -> list:
        return self._json_get("experience_json")

    @experience.setter
    def experience(self, v):
        self._json_set("experience_json", v)

    @property
    def projects(self) -> list:
        return self._json_get("projects_json")

    @projects.setter
    def projects(self, v):
        self._json_set("projects_json", v)

    @property
    def matched_skills(self) -> list:
        return self._json_get("matched_skills_json")

    @matched_skills.setter
    def matched_skills(self, v):
        self._json_set("matched_skills_json", v)

    @property
    def missing_skills(self) -> list:
        return self._json_get("missing_skills_json")

    @missing_skills.setter
    def missing_skills(self, v):
        self._json_set("missing_skills_json", v)

    @property
    def strengths(self) -> list:
        return self._json_get("strengths_json")

    @strengths.setter
    def strengths(self, v):
        self._json_set("strengths_json", v)

    @property
    def weaknesses(self) -> list:
        return self._json_get("weaknesses_json")

    @weaknesses.setter
    def weaknesses(self, v):
        self._json_set("weaknesses_json", v)

    # ── Derived helpers ────────────────────────────────────────────────────────

    @property
    def score_breakdown(self) -> dict:
        """Weighted component scores with labels."""
        return {
            "Technical Skills (40%)": round(self.skills_score, 1),
            "Relevant Experience (25%)": round(self.experience_score, 1),
            "Projects (15%)": round(self.projects_score, 1),
            "Education (10%)": round(self.education_score, 1),
            "Semantic Fit (10%)": round(self.semantic_score, 1),
        }

    @property
    def status_color(self) -> str:
        mapping = {
            "Shortlisted": "green",
            "Review": "yellow",
            "Not Recommended": "red",
        }
        return mapping.get(self.recommendation, "gray")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "jd_id": self.jd_id,
            "filename": self.filename,
            "name": self.name,
            "email": self.email,
            "phone": self.phone,
            "skills": self.skills,
            "education": self.education,
            "experience": self.experience,
            "projects": self.projects,
            "overall_score": round(self.overall_score, 1),
            "score_breakdown": self.score_breakdown,
            "matched_skills": self.matched_skills,
            "missing_skills": self.missing_skills,
            "strengths": self.strengths,
            "weaknesses": self.weaknesses,
            "recommendation": self.recommendation,
            "justification": self.justification,
            "status": self.status,
            "error_message": self.error_message,
            "created_at": self.created_at.isoformat(),
        }

    def __repr__(self) -> str:
        return f"<Candidate id={self.id} name={self.name!r} score={self.overall_score}>"
