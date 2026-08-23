"""
tests/test_matcher.py — Unit tests for the matching/scoring service.
"""
import pytest
from app import create_app
from services.matcher import match_resume_to_jd, _compute_overall_score, _validate_match_result, WEIGHTS


@pytest.fixture
def app_ctx():
    app = create_app("testing")
    with app.app_context():
        yield


SAMPLE_RESUME = {
    "name": "Test Candidate",
    "skills": ["Python", "Machine Learning", "SQL"],
    "experience": [{"title": "ML Engineer", "company": "Tech Co", "duration": "2 years", "description": "ML pipelines"}],
    "education": [{"degree": "B.Sc. CS", "institution": "MIT", "year": "2020", "gpa": "3.8"}],
    "projects": [],
}

SAMPLE_JD = {
    "title": "ML Engineer",
    "required_skills": ["Python", "Machine Learning"],
    "preferred_skills": ["Docker"],
    "experience_requirements": "2+ years",
    "education_requirements": "Bachelor's in CS",
}


def test_match_returns_required_keys(app_ctx):
    """match_resume_to_jd should return all required keys."""
    result = match_resume_to_jd(SAMPLE_RESUME, SAMPLE_JD)
    required = {"overall_score", "skills_score", "experience_score", "projects_score",
                "education_score", "semantic_score", "matched_skills", "missing_skills",
                "strengths", "weaknesses", "recommendation", "justification"}
    for key in required:
        assert key in result, f"Missing key: {key}"


def test_overall_score_in_range(app_ctx):
    """overall_score must be between 0 and 100."""
    result = match_resume_to_jd(SAMPLE_RESUME, SAMPLE_JD)
    assert 0 <= result["overall_score"] <= 100


def test_recommendation_is_valid(app_ctx):
    """recommendation must be one of the three valid values."""
    result = match_resume_to_jd(SAMPLE_RESUME, SAMPLE_JD)
    assert result["recommendation"] in {"Shortlisted", "Review", "Not Recommended"}


def test_compute_overall_score_weights():
    """Weighted score calculation should produce correct result."""
    components = {k: 100.0 for k in WEIGHTS}
    score = _compute_overall_score(components)
    assert score == 100.0


def test_compute_overall_score_zeros():
    """All-zero components should produce 0."""
    components = {k: 0.0 for k in WEIGHTS}
    score = _compute_overall_score(components)
    assert score == 0.0


def test_compute_overall_score_clamping():
    """Scores above 100 should be clamped."""
    components = {k: 999.0 for k in WEIGHTS}
    score = _compute_overall_score(components)
    assert score == 100.0


def test_validate_match_result_fixes_recommendation():
    """_validate_match_result should fix invalid recommendations."""
    data = {k: 80.0 for k in WEIGHTS}
    data.update({
        "matched_skills": [], "missing_skills": [],
        "strengths": [], "weaknesses": [],
        "recommendation": "INVALID",
        "justification": "",
    })
    validated = _validate_match_result(data)
    assert validated["recommendation"] in {"Shortlisted", "Review", "Not Recommended"}


def test_weights_sum_to_one():
    """WEIGHTS must sum to exactly 1.0."""
    total = sum(WEIGHTS.values())
    assert abs(total - 1.0) < 1e-9, f"WEIGHTS sum to {total}, expected 1.0"
