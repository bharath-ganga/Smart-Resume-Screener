"""
Job description CRUD endpoints.
"""
import logging
from typing import List

import aiosqlite
from fastapi import APIRouter, Depends, HTTPException, status

from database import get_db
from models import JobDescriptionCreate, JobDescriptionResponse

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["jobs"])


@router.post("/job-description", response_model=JobDescriptionResponse, status_code=201)
async def create_job_description(
    payload: JobDescriptionCreate,
    db: aiosqlite.Connection = Depends(get_db),
):
    """Create a new job description."""
    async with db.execute(
        "INSERT INTO job_descriptions (title, company, description) VALUES (?, ?, ?)",
        (payload.title, payload.company, payload.description),
    ) as cursor:
        jd_id = cursor.lastrowid
    await db.commit()

    async with db.execute("SELECT * FROM job_descriptions WHERE id = ?", (jd_id,)) as cursor:
        row = await cursor.fetchone()
    return dict(row)


@router.get("/job-descriptions", response_model=List[JobDescriptionResponse])
async def list_job_descriptions(db: aiosqlite.Connection = Depends(get_db)):
    """List all job descriptions."""
    async with db.execute(
        "SELECT * FROM job_descriptions ORDER BY created_at DESC"
    ) as cursor:
        rows = await cursor.fetchall()
    return [dict(r) for r in rows]


@router.get("/job-description/{jd_id}", response_model=JobDescriptionResponse)
async def get_job_description(jd_id: int, db: aiosqlite.Connection = Depends(get_db)):
    """Get a single job description."""
    async with db.execute("SELECT * FROM job_descriptions WHERE id = ?", (jd_id,)) as cursor:
        row = await cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="Job description not found")
    return dict(row)


@router.delete("/job-description/{jd_id}", status_code=204)
async def delete_job_description(jd_id: int, db: aiosqlite.Connection = Depends(get_db)):
    """Delete a job description."""
    await db.execute("DELETE FROM job_descriptions WHERE id = ?", (jd_id,))
    await db.commit()
