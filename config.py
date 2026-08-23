"""
config.py — Application configuration classes.
Loaded by the Flask app factory in app.py via environment variables.
"""
import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    """Base configuration shared by all environments."""

    # Flask
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-change-me")
    DEBUG = False
    TESTING = False

    # Environment detection
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    IS_VERCEL = "VERCEL" in os.environ or os.environ.get("VERCEL") == "1"

    # Database
    db_url = os.environ.get("DATABASE_URL")
    if db_url and db_url.startswith("postgres://"):
        db_url = db_url.replace("postgres://", "postgresql://", 1)

    if db_url:
        SQLALCHEMY_DATABASE_URI = db_url
    elif IS_VERCEL:
        SQLALCHEMY_DATABASE_URI = "sqlite:////tmp/resume_screener.db"
    else:
        SQLALCHEMY_DATABASE_URI = f"sqlite:///{os.path.join(BASE_DIR, 'resume_screener.db')}"

    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # File uploads
    if IS_VERCEL:
        UPLOAD_FOLDER = "/tmp/uploads"
    else:
        UPLOAD_FOLDER = os.path.join(BASE_DIR, "uploads")

    ALLOWED_EXTENSIONS = {"pdf", "txt"}
    MAX_CONTENT_LENGTH = int(os.environ.get("MAX_CONTENT_LENGTH", 16 * 1024 * 1024))  # 16 MB

    # LLM
    OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")
    OPENAI_BASE_URL = os.environ.get("OPENAI_BASE_URL", "")  # empty → use OpenAI default
    LLM_MODEL = os.environ.get("LLM_MODEL", "gpt-4o")

    # Demo mode: bypass real LLM calls with mock responses
    DEMO_MODE = os.environ.get("DEMO_MODE", "0") == "1" or not os.environ.get("OPENAI_API_KEY")


class DevelopmentConfig(Config):
    DEBUG = True


class ProductionConfig(Config):
    DEBUG = False


class TestingConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    DEMO_MODE = True
    WTF_CSRF_ENABLED = False


# Map string names to config classes
config_map = {
    "development": DevelopmentConfig,
    "production": ProductionConfig,
    "testing": TestingConfig,
    "default": DevelopmentConfig,
}
