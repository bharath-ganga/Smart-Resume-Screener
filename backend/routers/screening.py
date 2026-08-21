"""
Screening endpoint: score candidates against a job description using Gemini.
"""
import json
import logging
from typing import List

import aiosqlite
from fastapi import APIRouter, Depends, HTTPException

from database import get_db
from models import ScreeningRequest, ScreeningResponse, ScreeningResultItem, ScreeningHistoryItem
from services.gemini_service import score_candidate

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["screening"])


@router.post("/screen", response_model=ScreeningResponse)
async def screen_candidates(
    payload: ScreeningRequest,
    db: aiosqlite.Connection = Depends(get_db),
):
    """
    Score each candidate in candidate_ids against the given job description.
    Uses Gemini to compute 1–10 match score + justification.
    Stores results in the screenings table.
    """
    # 1. Fetch job description
    async with db.execute(
        "SELECT * FROM job_descriptions WHERE id = ?", (payload.job_id,)
    ) as cursor:
        jd_row = await cursor.fetchone()
    if not jd_row:
        raise HTTPException(status_code=404, detail="Job description not found")

    jd = dict(jd_row)
    job_description_text = jd["description"]
    threshold = payload.threshold or 6

    results: List[ScreeningResultItem] = []

    for cid in payload.candidate_ids:
        # 2. Fetch candidate
        async with db.execute("SELECT * FROM candidates WHERE id = ?", (cid,)) as cursor:
            c_row = await cursor.fetchone()
        if not c_row:
            logger.warning("Candidate %d not found, skipping", cid)
            continue

        c = dict(c_row)
        parsed_data = {
            "name": c.get("name"),
            "email": c.get("email"),
            "phone": c.get("phone"),
            "skills": json.loads(c.get("skills") or "[]"),
            "experience": json.loads(c.get("experience") or "[]"),
            "education": json.loads(c.get("education") or "[]"),
            "total_experience_years": c.get("total_experience_years"),
        }

        # 3. Score with Gemini
        scoring = await score_candidate(parsed_data, job_description_text)

        score = scoring.get("score", 1)
        shortlisted = score >= threshold

        # 4. Upsert into screenings table
        await db.execute(
            """
            INSERT INTO screenings
                (job_id, candidate_id, score, summary, strengths, gaps,
                 skills_match_percentage, recommendation, shortlisted)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(job_id, candidate_id) DO UPDATE SET
                score=excluded.score,
                summary=excluded.summary,
                strengths=excluded.strengths,
                gaps=excluded.gaps,
                skills_match_percentage=excluded.skills_match_percentage,
                recommendation=excluded.recommendation,
                shortlisted=excluded.shortlisted,
                screened_at=datetime('now')
            """,
            (
                payload.job_id,
                cid,
                score,
                scoring.get("summary", ""),
                json.dumps(scoring.get("strengths", [])),
                json.dumps(scoring.get("gaps", [])),
                scoring.get("skills_match_percentage", 0),
                scoring.get("recommendation", "Not Recommended"),
                1 if shortlisted else 0,
            ),
        )

        results.append(
            ScreeningResultItem(
                candidate_id=cid,
                candidate_name=c.get("name"),
                candidate_email=c.get("email"),
                filename=c["filename"],
                score=score,
                summary=scoring.get("summary", ""),
                strengths=scoring.get("strengths", []),
                gaps=scoring.get("gaps", []),
                skills_match_percentage=scoring.get("skills_match_percentage", 0),
                recommendation=scoring.get("recommendation", "Not Recommended"),
                shortlisted=shortlisted,
            )
        )

    await db.commit()

    # Sort by score descending
    results.sort(key=lambda r: r.score, reverse=True)
    shortlisted_count = sum(1 for r in results if r.shortlisted)

    return ScreeningResponse(
        job_id=payload.job_id,
        job_title=jd["title"],
        total_screened=len(results),
        shortlisted_count=shortlisted_count,
        threshold=threshold,
        results=results,
    )


@router.get("/screenings/{job_id}", response_model=List[ScreeningHistoryItem])
async def get_screening_history(
    job_id: int, db: aiosqlite.Connection = Depends(get_db)
):
    """Return all past screening results for a job."""
    async with db.execute(
        """
        SELECT s.*, c.name as candidate_name
        FROM screenings s
        LEFT JOIN candidates c ON c.id = s.candidate_id
        WHERE s.job_id = ?
        ORDER BY s.score DESC
        """,
        (job_id,),
    ) as cursor:
        rows = await cursor.fetchall()
    return [dict(r) for r in rows]


@router.get("/stats")
async def get_stats(db: aiosqlite.Connection = Depends(get_db)):
    """Dashboard stats."""
    async with db.execute("SELECT COUNT(*) as n FROM candidates") as c:
        total_candidates = (await c.fetchone())["n"]
    async with db.execute("SELECT COUNT(*) as n FROM job_descriptions") as c:
        total_jobs = (await c.fetchone())["n"]
    async with db.execute("SELECT COUNT(*) as n FROM screenings") as c:
        total_screenings = (await c.fetchone())["n"]
    async with db.execute("SELECT COUNT(*) as n FROM screenings WHERE shortlisted=1") as c:
        shortlisted_total = (await c.fetchone())["n"]
    async with db.execute("SELECT AVG(score) as avg FROM screenings") as c:
        row = await c.fetchone()
        avg_score = round(row["avg"], 1) if row["avg"] else None

    return {
        "total_candidates": total_candidates,
        "total_jobs": total_jobs,
        "total_screenings": total_screenings,
        "shortlisted_total": shortlisted_total,
        "avg_score": avg_score,
    }
