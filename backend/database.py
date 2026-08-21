import aiosqlite
import json
import logging
from pathlib import Path
from config import DATABASE_URL

logger = logging.getLogger(__name__)

DB_PATH = DATABASE_URL


async def get_db() -> aiosqlite.Connection:
    """Dependency: yields an aiosqlite connection."""
    db = await aiosqlite.connect(DB_PATH)
    db.row_factory = aiosqlite.Row
    try:
        yield db
    finally:
        await db.close()


async def init_db():
    """Create all tables on startup."""
    async with aiosqlite.connect(DB_PATH) as db:
        await db.executescript("""
            CREATE TABLE IF NOT EXISTS candidates (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                filename        TEXT NOT NULL,
                name            TEXT,
                email           TEXT,
                phone           TEXT,
                skills          TEXT DEFAULT '[]',
                experience      TEXT DEFAULT '[]',
                education       TEXT DEFAULT '[]',
                total_experience_years REAL,
                raw_text        TEXT,
                uploaded_at     TEXT DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS job_descriptions (
                id          INTEGER PRIMARY KEY AUTOINCREMENT,
                title       TEXT NOT NULL,
                company     TEXT,
                description TEXT NOT NULL,
                created_at  TEXT DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS screenings (
                id              INTEGER PRIMARY KEY AUTOINCREMENT,
                job_id          INTEGER NOT NULL,
                candidate_id    INTEGER NOT NULL,
                score           INTEGER NOT NULL,
                summary         TEXT,
                strengths       TEXT DEFAULT '[]',
                gaps            TEXT DEFAULT '[]',
                skills_match_percentage INTEGER,
                recommendation  TEXT,
                shortlisted     INTEGER DEFAULT 0,
                screened_at     TEXT DEFAULT (datetime('now')),
                FOREIGN KEY (job_id) REFERENCES job_descriptions(id),
                FOREIGN KEY (candidate_id) REFERENCES candidates(id),
                UNIQUE(job_id, candidate_id)
            );
        """)
        await db.commit()
    logger.info("Database initialised at %s", DB_PATH)
