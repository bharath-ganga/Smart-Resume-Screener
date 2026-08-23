"""
routes/main.py — Page routes for the recruiter-facing UI.
"""
from flask import Blueprint, render_template, abort
from database import db
from models.candidate import Candidate
from models.job_description import JobDescription

main_bp = Blueprint("main", __name__)


@main_bp.route("/")
def index():
    """Landing page with JD input + file upload form."""
    return render_template("index.html")


@main_bp.route("/dashboard")
@main_bp.route("/dashboard/<int:jd_id>")
def dashboard(jd_id: int = None):
    """Recruiter dashboard showing all candidates for a screening session."""
    if jd_id:
        jd = JobDescription.query.get_or_404(jd_id)
        candidates = (
            Candidate.query.filter_by(jd_id=jd_id)
            .order_by(Candidate.overall_score.desc())
            .all()
        )
    else:
        # Show most recent JD by default
        jd = JobDescription.query.order_by(JobDescription.id.desc()).first()
        if jd:
            candidates = (
                Candidate.query.filter_by(jd_id=jd.id)
                .order_by(Candidate.overall_score.desc())
                .all()
            )
        else:
            candidates = []

    # Dashboard statistics
    stats = _compute_stats(candidates)

    # All JDs for the session switcher dropdown
    all_jds = JobDescription.query.order_by(JobDescription.id.desc()).all()

    return render_template(
        "dashboard.html",
        jd=jd,
        candidates=candidates,
        stats=stats,
        all_jds=all_jds,
    )


@main_bp.route("/candidate/<int:candidate_id>")
def candidate_detail(candidate_id: int):
    """Detailed analysis page for one candidate."""
    candidate = Candidate.query.get_or_404(candidate_id)
    jd = candidate.job_description
    return render_template("candidate.html", candidate=candidate, jd=jd)


def _compute_stats(candidates: list) -> dict:
    """Compute dashboard summary statistics from a list of Candidate objects."""
    analyzed = [c for c in candidates if c.status == "analyzed"]
    shortlisted = sum(1 for c in analyzed if c.recommendation == "Shortlisted")
    review = sum(1 for c in analyzed if c.recommendation == "Review")
    rejected = sum(1 for c in analyzed if c.recommendation == "Not Recommended")
    scores = [c.overall_score for c in analyzed]
    avg_score = round(sum(scores) / len(scores), 1) if scores else 0

    return {
        "total": len(candidates),
        "analyzed": len(analyzed),
        "shortlisted": shortlisted,
        "review": review,
        "rejected": rejected,
        "avg_score": avg_score,
    }
