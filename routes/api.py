"""
routes/api.py — REST API endpoints for the frontend JavaScript.

All responses are JSON.
"""
from flask import Blueprint, jsonify, request, current_app
from database import db
from models.candidate import Candidate
from models.job_description import JobDescription

api_bp = Blueprint("api", __name__)


@api_bp.route("/candidates")
def list_candidates():
    """
    GET /api/candidates?jd_id=<int>&search=<str>&sort=<field>&order=<asc|desc>
    Returns paginated candidates list for the dashboard table.
    """
    jd_id = request.args.get("jd_id", type=int)
    search = request.args.get("search", "").strip().lower()
    sort_field = request.args.get("sort", "overall_score")
    order = request.args.get("order", "desc")

    query = Candidate.query
    if jd_id:
        query = query.filter_by(jd_id=jd_id)

    # Search by name or filename
    if search:
        query = query.filter(
            db.or_(
                Candidate.name.ilike(f"%{search}%"),
                Candidate.filename.ilike(f"%{search}%"),
            )
        )

    # Sorting
    sort_column_map = {
        "overall_score": Candidate.overall_score,
        "name": Candidate.name,
        "created_at": Candidate.created_at,
        "recommendation": Candidate.recommendation,
    }
    sort_col = sort_column_map.get(sort_field, Candidate.overall_score)
    if order == "asc":
        query = query.order_by(sort_col.asc())
    else:
        query = query.order_by(sort_col.desc())

    candidates = query.all()
    return jsonify([c.to_dict() for c in candidates])


@api_bp.route("/candidates/<int:candidate_id>")
def get_candidate(candidate_id: int):
    """GET /api/candidates/<id> — Full candidate data."""
    candidate = Candidate.query.get_or_404(candidate_id)
    return jsonify(candidate.to_dict())


@api_bp.route("/candidates/<int:candidate_id>", methods=["DELETE"])
def delete_candidate(candidate_id: int):
    """DELETE /api/candidates/<id>"""
    candidate = Candidate.query.get_or_404(candidate_id)
    db.session.delete(candidate)
    db.session.commit()
    return jsonify({"message": "Candidate deleted."})


@api_bp.route("/sessions")
def list_sessions():
    """GET /api/sessions — All JD screening sessions."""
    jds = JobDescription.query.order_by(JobDescription.id.desc()).all()
    return jsonify([j.to_dict() for j in jds])


@api_bp.route("/sessions/<int:jd_id>")
def get_session(jd_id: int):
    """GET /api/sessions/<id> — Full JD session data."""
    jd = JobDescription.query.get_or_404(jd_id)
    return jsonify(jd.to_dict())


@api_bp.route("/sessions/<int:jd_id>", methods=["DELETE"])
def delete_session(jd_id: int):
    """DELETE /api/sessions/<id> — Delete entire session (cascades candidates)."""
    jd = JobDescription.query.get_or_404(jd_id)
    db.session.delete(jd)
    db.session.commit()
    return jsonify({"message": "Session deleted."})


@api_bp.route("/demo-mode")
def demo_mode_status():
    """GET /api/demo-mode — Returns whether demo mode is active."""
    return jsonify({"demo_mode": current_app.config.get("DEMO_MODE", False)})
