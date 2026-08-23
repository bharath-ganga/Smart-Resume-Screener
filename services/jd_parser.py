"""
services/jd_parser.py — Parse a raw job description into structured requirements using an LLM.
"""
import logging
from flask import current_app
from services.prompts import jd_parsing_prompt
from services.llm_client import call_llm, parse_json_response, LLMError

logger = logging.getLogger(__name__)


def _validate_parsed_jd(data: dict) -> dict:
    """Normalise a parsed JD dict with safe defaults."""
    defaults = {
        "title": "Open Position",
        "required_skills": [],
        "preferred_skills": [],
        "experience_requirements": "",
        "education_requirements": "",
    }
    for key, default in defaults.items():
        if key not in data or data[key] is None:
            data[key] = default

    for key in ("required_skills", "preferred_skills"):
        if not isinstance(data[key], list):
            data[key] = []

    return data


def parse_jd(jd_text: str) -> dict:
    """
    Parse raw job description text into a structured dictionary.

    Returns
    -------
    dict with keys: title, required_skills, preferred_skills,
                    experience_requirements, education_requirements
    """
    if current_app.config.get("DEMO_MODE"):
        from services.mock_responses import get_mock_jd_parse
        logger.info("[DEMO MODE] Returning mock parsed JD")
        return _validate_parsed_jd(get_mock_jd_parse())

    system_prompt, user_prompt = jd_parsing_prompt(jd_text)
    try:
        raw = call_llm(system_prompt, user_prompt)
        parsed = parse_json_response(raw)
        return _validate_parsed_jd(parsed)
    except LLMError as e:
        logger.error("JD parsing failed: %s", e)
        return _validate_parsed_jd({})
