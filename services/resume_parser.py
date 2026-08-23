"""
services/resume_parser.py — Parse raw resume text into structured JSON using an LLM.

In demo mode, returns pre-baked mock data instead of making API calls.
"""
import logging
from flask import current_app
from services.prompts import resume_extraction_prompt
from services.llm_client import call_llm, parse_json_response, LLMError

logger = logging.getLogger(__name__)

# Required top-level keys in a valid parsed resume
_REQUIRED_KEYS = {"name", "skills", "education", "experience", "projects"}


def _validate_parsed_resume(data: dict) -> dict:
    """
    Validate and normalise a parsed resume dict.
    Fills in missing keys with safe defaults so the rest of the
    pipeline never has to handle KeyError.
    """
    defaults = {
        "name": "Unknown",
        "email": "",
        "phone": "",
        "skills": [],
        "education": [],
        "experience": [],
        "projects": [],
    }
    for key, default in defaults.items():
        if key not in data or data[key] is None:
            data[key] = default

    # Ensure list fields are actually lists
    for key in ("skills", "education", "experience", "projects"):
        if not isinstance(data[key], list):
            data[key] = []

    return data


def parse_resume(resume_text: str, mock_index: int = 0) -> dict:
    """
    Parse raw resume text into a structured dictionary.

    Parameters
    ----------
    resume_text : str
        Plain text extracted from the PDF/TXT.
    mock_index : int
        Used in demo mode to cycle through different mock profiles.

    Returns
    -------
    dict with keys: name, email, phone, skills, education, experience, projects
    """
    if current_app.config.get("DEMO_MODE"):
        from services.mock_responses import get_mock_resume_parse
        logger.info("[DEMO MODE] Returning mock parsed resume (index=%d)", mock_index)
        return _validate_parsed_resume(get_mock_resume_parse(mock_index))

    system_prompt, user_prompt = resume_extraction_prompt(resume_text)
    try:
        raw = call_llm(system_prompt, user_prompt)
        parsed = parse_json_response(raw)
        return _validate_parsed_resume(parsed)
    except LLMError as e:
        logger.error("Resume parsing failed: %s", e)
        # Return minimal structure so the pipeline can continue
        return _validate_parsed_resume({"name": "Parse Error", "skills": [], "email": "", "phone": ""})
