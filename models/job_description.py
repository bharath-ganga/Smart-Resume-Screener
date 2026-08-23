"""
models/job_description.py — SQLAlchemy model for a job description session.

One JobDescription record groups all candidates uploaded together in the
same screening session.
"""
import json
from datetime import datetime, timezone
from database import db


class JobDescription(db.Model):
    __tablename__ = "job_descriptions"

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(256), nullable=False, default="Untitled Position")
    raw_text = db.Column(db.Text, nullable=False)

    # Parsed fields stored as JSON strings
    required_skills_json = db.Column(db.Text, default="[]")
    preferred_skills_json = db.Column(db.Text, default="[]")
    experience_requirements = db.Column(db.Text, default="")
    education_requirements = db.Column(db.Text, default="")

    created_at = db.Column(
        db.DateTime, default=lambda: datetime.now(timezone.utc), nullable=False
    )

    # Relationship: one JD → many candidates
    candidates = db.relationship(
        "Candidate", back_populates="job_description", cascade="all, delete-orphan"
    )

    # ── Convenience properties ─────────────────────────────────────────────────

    @property
    def required_skills(self) -> list:
        try:
            return json.loads(self.required_skills_json or "[]")
        except (json.JSONDecodeError, TypeError):
            return []

    @required_skills.setter
    def required_skills(self, value: list):
        self.required_skills_json = json.dumps(value)

    @property
    def preferred_skills(self) -> list:
        try:
            return json.loads(self.preferred_skills_json or "[]")
        except (json.JSONDecodeError, TypeError):
            return []

    @preferred_skills.setter
    def preferred_skills(self, value: list):
        self.preferred_skills_json = json.dumps(value)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "title": self.title,
            "raw_text": self.raw_text,
            "required_skills": self.required_skills,
            "preferred_skills": self.preferred_skills,
            "experience_requirements": self.experience_requirements,
            "education_requirements": self.education_requirements,
            "created_at": self.created_at.isoformat(),
            "candidate_count": len(self.candidates),
        }

    def __repr__(self) -> str:
        return f"<JobDescription id={self.id} title={self.title!r}>"
