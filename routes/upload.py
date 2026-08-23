"""
routes/upload.py — Handles the resume + JD upload and triggers the analysis pipeline.

POST /upload
  - Validates JD text and uploaded PDF/TXT files
  - Saves files to disk
  - Extracts text, parses resume + JD, runs matching
  - Persists results to the database
  - Redirects to the dashboard
"""
import os
import logging
from flask import Blueprint, request, redirect, url_for, flash, current_app, jsonify
from werkzeug.utils import secure_filename
from database import db
from models.candidate import Candidate
from models.job_description import JobDescription
from services.pdf_parser import extract_text, PDFParserError
from services.resume_parser import parse_resume
from services.jd_parser import parse_jd
from services.matcher import match_resume_to_jd

logger = logging.getLogger(__name__)

upload_bp = Blueprint("upload", __name__)

ALLOWED_EXTENSIONS = {"pdf", "txt"}
MAX_FILES = 20  # safety limit


def _allowed_file(filename: str) -> bool:
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS
    )


@upload_bp.route("/upload", methods=["POST"])
def upload():
    """
    Main upload endpoint.

    Form fields:
        job_description  (text)
        resumes[]        (one or more files)

    Returns redirect to /dashboard/<jd_id> on success.
    Returns JSON error on AJAX or redirect with flash on form submit.
    """
    is_ajax = request.headers.get("X-Requested-With") == "XMLHttpRequest"

    # ── Validate JD text ───────────────────────────────────────────────────────
    jd_text = request.form.get("job_description", "").strip()
    if not jd_text:
        msg = "Job description cannot be empty."
        return (jsonify({"error": msg}), 400) if is_ajax else (_flash_redirect(msg))

    # ── Validate files ─────────────────────────────────────────────────────────
    files = request.files.getlist("resumes[]")
    valid_files = [f for f in files if f and f.filename and _allowed_file(f.filename)]

    if not valid_files:
        msg = "Please upload at least one PDF or TXT resume file."
        return (jsonify({"error": msg}), 400) if is_ajax else (_flash_redirect(msg))

    if len(valid_files) > MAX_FILES:
        msg = f"Too many files. Maximum {MAX_FILES} resumes per session."
        return (jsonify({"error": msg}), 400) if is_ajax else (_flash_redirect(msg))

    upload_folder = current_app.config["UPLOAD_FOLDER"]
    demo_mode = current_app.config.get("DEMO_MODE", False)

    # ── Parse and store the Job Description ───────────────────────────────────
    parsed_jd = parse_jd(jd_text)
    jd_record = JobDescription(
        title=parsed_jd.get("title", "Open Position"),
        raw_text=jd_text,
        experience_requirements=parsed_jd.get("experience_requirements", ""),
        education_requirements=parsed_jd.get("education_requirements", ""),
    )
    jd_record.required_skills = parsed_jd.get("required_skills", [])
    jd_record.preferred_skills = parsed_jd.get("preferred_skills", [])
    db.session.add(jd_record)
    db.session.flush()  # get jd_record.id without committing

    results = []

    # ── Process each resume ────────────────────────────────────────────────────
    for idx, file in enumerate(valid_files):
        filename = secure_filename(file.filename)
        filepath = os.path.join(upload_folder, filename)

        # Handle duplicate filenames by adding a suffix
        base, ext = os.path.splitext(filename)
        counter = 1
        while os.path.exists(filepath):
            filename = f"{base}_{counter}{ext}"
            filepath = os.path.join(upload_folder, filename)
            counter += 1

        candidate = Candidate(jd_id=jd_record.id, filename=filename, status="pending")
        db.session.add(candidate)
        db.session.flush()  # get candidate.id

        try:
            # 1. Save file
            file.save(filepath)

            # 2. Extract text
            text = extract_text(filepath)
            candidate.extracted_text = text

            # 3. Parse resume
            parsed_resume = parse_resume(text, mock_index=idx)
            candidate.name = parsed_resume.get("name", "Unknown")
            candidate.email = parsed_resume.get("email", "")
            candidate.phone = parsed_resume.get("phone", "")
            candidate.skills = parsed_resume.get("skills", [])
            candidate.education = parsed_resume.get("education", [])
            candidate.experience = parsed_resume.get("experience", [])
            candidate.projects = parsed_resume.get("projects", [])

            # 4. Match against JD
            match_result = match_resume_to_jd(parsed_resume, parsed_jd, mock_index=idx)
            candidate.overall_score = match_result["overall_score"]
            candidate.skills_score = match_result["skills_score"]
            candidate.experience_score = match_result["experience_score"]
            candidate.projects_score = match_result["projects_score"]
            candidate.education_score = match_result["education_score"]
            candidate.semantic_score = match_result["semantic_score"]
            candidate.matched_skills = match_result["matched_skills"]
            candidate.missing_skills = match_result["missing_skills"]
            candidate.strengths = match_result["strengths"]
            candidate.weaknesses = match_result["weaknesses"]
            candidate.recommendation = match_result["recommendation"]
            candidate.justification = match_result["justification"]
            candidate.status = "analyzed"

            results.append({"filename": filename, "name": candidate.name, "score": candidate.overall_score})
            logger.info("Processed %s → %s (%.1f)", filename, candidate.name, candidate.overall_score)

        except PDFParserError as e:
            candidate.status = "error"
            candidate.error_message = str(e)
            logger.warning("PDF parse error for %s: %s", filename, e)
            results.append({"filename": filename, "error": str(e)})

        except Exception as e:
            candidate.status = "error"
            candidate.error_message = f"Unexpected error: {str(e)[:500]}"
            logger.exception("Unexpected error processing %s", filename)
            results.append({"filename": filename, "error": str(e)})

    db.session.commit()

    if is_ajax:
        return jsonify({"jd_id": jd_record.id, "results": results})

    flash(f"Processed {len(results)} resume(s) successfully!", "success")
    return redirect(url_for("main.dashboard", jd_id=jd_record.id))


def _flash_redirect(message: str, category: str = "error"):
    flash(message, category)
    return redirect(url_for("main.index"))
