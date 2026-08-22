import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")
load_dotenv()

# Gemini API
GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")

# Database
DATABASE_URL: str = os.getenv("DATABASE_URL", str(BASE_DIR / "resume_screener.db"))

# Upload directory
UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", str(BASE_DIR / "uploads"))
Path(UPLOAD_DIR).mkdir(parents=True, exist_ok=True)

# CORS origins
raw_origins = os.getenv("ALLOWED_ORIGINS", "")
if raw_origins:
    ALLOWED_ORIGINS: list = [o.strip() for o in raw_origins.split(",") if o.strip()]
else:
    ALLOWED_ORIGINS: list = [
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "https://smart-resume-screener.vercel.app",
    ]

# Shortlisting defaults
DEFAULT_SHORTLIST_THRESHOLD: int = 6  # score >= 6 → shortlisted
