"""
Resume upload and candidate listing endpoints.
"""
import json
import logging
import os
import shutil
from pathlib import Path
from typing import List

import aiosqlite
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import JSONResponse

from config import UPLOAD_DIR
from database import get_db
from models import CandidateResponse
from services.parser import extract_text, clean_text
from services.gemini_service import extract_resume_data

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["resumes"])

ALLOWED_EXTENSIONS = {".pdf", ".txt", ".text"}


def _row_to_candidate(row: aiosqlite.Row) -> dict:
    d = dict(row)
    d["skills"] = json.loads(d.get("skills") or "[]")
    d["experience"] = json.loads(d.get("experience") or "[]")
    d["education"] = json.loads(d.get("education") or "[]")
    return d


@router.post("/upload-resume", response_model=CandidateResponse, status_code=201)
async def upload_resume(
    file: UploadFile = File(...),
    db: aiosqlite.Connection = Depends(get_db),
):
    """Upload a PDF or TXT resume, parse it with Gemini, and store in DB."""
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{ext}'. Allowed: {ALLOWED_EXTENSIONS}",
        )

    # Save file
    save_path = os.path.join(UPLOAD_DIR, file.filename)
    with open(save_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    # Extract text
    raw_text = extract_text(save_path)
    raw_text = clean_text(raw_text)

    if not raw_text:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not extract text from the uploaded file.",
        )

    # Parse with Gemini
    parsed = await extract_resume_data(raw_text)
    if parsed is None:
        parsed = {}

    skills = json.dumps(parsed.get("skills", []))
    experience = json.dumps(parsed.get("experience", []))
    education = json.dumps(parsed.get("education", []))

    # Upsert into DB (replace if same filename)
    async with db.execute(
        """
        INSERT INTO candidates (filename, name, email, phone, skills, experience,
                                education, total_experience_years, raw_text)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            file.filename,
            parsed.get("name"),
            parsed.get("email"),
            parsed.get("phone"),
            skills,
            experience,
            education,
            parsed.get("total_experience_years"),
            raw_text[:20000],  # cap stored text
        ),
    ) as cursor:
        candidate_id = cursor.lastrowid

    await db.commit()

    # Return full candidate record
    async with db.execute("SELECT * FROM candidates WHERE id = ?", (candidate_id,)) as cursor:
        row = await cursor.fetchone()

    candidate = _row_to_candidate(row)
    candidate["parsed_data"] = {
        "name": candidate.get("name"),
        "email": candidate.get("email"),
        "phone": candidate.get("phone"),
        "skills": candidate["skills"],
        "experience": candidate["experience"],
        "education": candidate["education"],
        "total_experience_years": candidate.get("total_experience_years"),
    }
    return candidate


@router.get("/candidates", response_model=List[CandidateResponse])
async def list_candidates(db: aiosqlite.Connection = Depends(get_db)):
    """Return all uploaded candidates."""
    async with db.execute("SELECT * FROM candidates ORDER BY uploaded_at DESC") as cursor:
        rows = await cursor.fetchall()
    return [_row_to_candidate(r) for r in rows]


@router.get("/candidate/{candidate_id}", response_model=CandidateResponse)
async def get_candidate(candidate_id: int, db: aiosqlite.Connection = Depends(get_db)):
    """Return a single candidate by ID."""
    async with db.execute("SELECT * FROM candidates WHERE id = ?", (candidate_id,)) as cursor:
        row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Candidate not found")
    candidate = _row_to_candidate(row)
    candidate["parsed_data"] = {
        "name": candidate.get("name"),
        "email": candidate.get("email"),
        "phone": candidate.get("phone"),
        "skills": candidate["skills"],
        "experience": candidate["experience"],
        "education": candidate["education"],
        "total_experience_years": candidate.get("total_experience_years"),
    }
    return candidate


@router.delete("/candidate/{candidate_id}", status_code=204)
async def delete_candidate(candidate_id: int, db: aiosqlite.Connection = Depends(get_db)):
    """Delete a candidate from the database."""
    await db.execute("DELETE FROM candidates WHERE id = ?", (candidate_id,))
    await db.commit()
    return JSONResponse(status_code=204, content=None)
