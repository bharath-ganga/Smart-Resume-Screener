"""
services/matcher.py — Semantically match a parsed resume against a parsed JD.

Scoring weights:
  Technical Skills   40%
  Relevant Experience 25%
  Projects           15%
  Education          10%
  Semantic Fit       10%

In demo mode, returns pre-baked mock match results.
"""
import logging
from flask import current_app
from services.prompts import matching_prompt
from services.llm_client import call_llm, parse_json_response, LLMError

logger = logging.getLogger(__name__)

# Scoring component weights (must sum to 1.0)
WEIGHTS = {
    "skills_score": 0.40,
    "experience_score": 0.25,
    "projects_score": 0.15,
    "education_score": 0.10,
    "semantic_score": 0.10,
}


def _compute_overall_score(component_scores: dict) -> float:
    """
    Compute the weighted overall score from component scores.

    Parameters
    ----------
    component_scores : dict
        Keys must match WEIGHTS keys; values are floats 0–100.

    Returns
    -------
    float in range [0, 100]
    """
    total = 0.0
    for key, weight in WEIGHTS.items():
        score = float(component_scores.get(key, 0))
        score = max(0.0, min(100.0, score))  # clamp
        total += score * weight
    return round(total, 1)


def _validate_match_result(data: dict) -> dict:
    """Validate and normalise an LLM match result dict."""
    # Clamp numeric scores
    for key in ("skills_score", "experience_score", "projects_score", "education_score", "semantic_score"):
        data[key] = max(0.0, min(100.0, float(data.get(key, 0))))

    # Ensure list fields
    for key in ("matched_skills", "missing_skills", "strengths", "weaknesses"):
        if not isinstance(data.get(key), list):
            data[key] = []

    # Validate recommendation
    valid_recommendations = {"Shortlisted", "Review", "Not Recommended"}
    if data.get("recommendation") not in valid_recommendations:
        # Derive from score if LLM gave an invalid value
        score = _compute_overall_score(data)
        if score >= 70:
            data["recommendation"] = "Shortlisted"
        elif score >= 45:
            data["recommendation"] = "Review"
        else:
            data["recommendation"] = "Not Recommended"

    if not isinstance(data.get("justification"), str):
        data["justification"] = ""

    return data


def match_resume_to_jd(parsed_resume: dict, parsed_jd: dict, mock_index: int = 0) -> dict:
    """
    Semantically match a parsed resume against a parsed JD.

    Parameters
    ----------
    parsed_resume : dict
    parsed_jd : dict
    mock_index : int
        Used in demo mode to cycle through different mock results.

    Returns
    -------
    dict with keys:
        overall_score, skills_score, experience_score, projects_score,
        education_score, semantic_score, matched_skills, missing_skills,
        strengths, weaknesses, recommendation, justification
    """
    if current_app.config.get("DEMO_MODE"):
        from services.mock_responses import get_mock_match_result
        logger.info("[DEMO MODE] Returning mock match result (index=%d)", mock_index)
        result = _validate_match_result(get_mock_match_result(mock_index))
        result["overall_score"] = _compute_overall_score(result)
        return result

    system_prompt, user_prompt = matching_prompt(parsed_resume, parsed_jd)
    try:
        raw = call_llm(system_prompt, user_prompt)
        data = parse_json_response(raw)
        validated = _validate_match_result(data)
        validated["overall_score"] = _compute_overall_score(validated)
        return validated
    except LLMError as e:
        logger.error("Matching failed: %s", e)
        # Return a safe zero-score result
        fallback = {
            "skills_score": 0.0,
            "experience_score": 0.0,
            "projects_score": 0.0,
            "education_score": 0.0,
            "semantic_score": 0.0,
            "matched_skills": [],
            "missing_skills": [],
            "strengths": [],
            "weaknesses": [f"Analysis failed: {str(e)[:200]}"],
            "recommendation": "Review",
            "justification": f"Automated analysis could not be completed: {str(e)[:200]}",
        }
        fallback["overall_score"] = 0.0
        return fallback
