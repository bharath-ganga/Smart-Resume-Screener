"""
FastAPI entry point — Smart Resume Screener API
"""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import ALLOWED_ORIGINS
from database import init_db
from routers import resumes, jobs, screening

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Run startup tasks (DB init) then yield."""
    await init_db()
    yield


app = FastAPI(
    title="Smart Resume Screener API",
    description="Intelligently parse resumes and match them with job descriptions using Google Gemini.",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS if "*" not in ALLOWED_ORIGINS else ["*"],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(resumes.router)
app.include_router(jobs.router)
app.include_router(screening.router)


@app.get("/", tags=["health"])
async def root():
    return {
        "status": "ok",
        "service": "Smart Resume Screener",
        "docs": "/docs",
    }


@app.get("/health", tags=["health"])
async def health():
    return {"status": "healthy"}
