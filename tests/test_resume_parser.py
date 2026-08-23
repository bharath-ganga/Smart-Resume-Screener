"""
tests/test_resume_parser.py — Unit tests for resume parsing (demo mode).
"""
import pytest
from app import create_app
from services.resume_parser import parse_resume, _validate_parsed_resume


@pytest.fixture
def app_ctx():
    app = create_app("testing")  # DEMO_MODE=True in testing config
    with app.app_context():
        yield


def test_parse_resume_returns_dict(app_ctx):
    """parse_resume should return a dict with required keys."""
    result = parse_resume("Sample resume text", mock_index=0)
    assert isinstance(result, dict)
    for key in ("name", "email", "phone", "skills", "education", "experience", "projects"):
        assert key in result, f"Missing key: {key}"


def test_parse_resume_skills_is_list(app_ctx):
    """Skills should always be a list."""
    result = parse_resume("Any text", mock_index=0)
    assert isinstance(result["skills"], list)


def test_parse_resume_cycles_mock(app_ctx):
    """Different mock_index values should return different profiles."""
    r0 = parse_resume("text", mock_index=0)
    r1 = parse_resume("text", mock_index=1)
    assert r0["name"] != r1["name"]


def test_validate_parsed_resume_fills_defaults():
    """_validate_parsed_resume should fill missing keys with defaults."""
    result = _validate_parsed_resume({})
    assert result["name"] == "Unknown"
    assert result["skills"] == []
    assert result["education"] == []
    assert result["experience"] == []


def test_validate_parsed_resume_fixes_non_list():
    """_validate_parsed_resume should convert non-list fields to lists."""
    result = _validate_parsed_resume({"skills": "Python, Java"})
    assert isinstance(result["skills"], list)
