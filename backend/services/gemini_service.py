"""
Gemini AI service for:
1. Structured resume data extraction
2. Candidate ↔ job-description match scoring

Uses the new google-genai SDK (google.genai).
"""
import json
import logging
import re
from typing import Any, Dict, Optional

try:
    from google import genai  # type: ignore
    GENAI_NEW = True
except ImportError:
    try:
        import google.generativeai as genai_old  # type: ignore
    except ImportError:
        genai_old = None
    GENAI_NEW = False

from config import GEMINI_API_KEY

logger = logging.getLogger(__name__)


CANDIDATE_MODELS = [
    "gemini-3.5-flash",
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash-lite",
    "gemini-3.7-flash",
    "gemini-flash-lite-latest",
]


def _generate(prompt: str) -> Optional[str]:
    """Generate text from a prompt using whichever SDK/model is available."""
    if not GEMINI_API_KEY:
        return None

    for model_name in CANDIDATE_MODELS:
        try:
            if GENAI_NEW:
                client = genai.Client(api_key=GEMINI_API_KEY)
                response = client.models.generate_content(
                    model=model_name,
                    contents=prompt,
                )
                if response and response.text:
                    return response.text
            else:
                genai_old.configure(api_key=GEMINI_API_KEY)
                model = genai_old.GenerativeModel(model_name)
                response = model.generate_content(prompt)
                if response and response.text:
                    return response.text
        except Exception as e:
            logger.warning("Gemini generation failed for model %s: %s", model_name, e)
            continue

    logger.error("All Gemini models failed to generate content.")
    return None


def _safe_parse_json(text: str) -> Optional[Dict[str, Any]]:
    """Strip markdown fences and parse JSON from model output."""
    text = re.sub(r"```(?:json)?\s*", "", text)
    text = re.sub(r"```", "", text)
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            try:
                return json.loads(match.group())
            except Exception:
                pass
    logger.error("Failed to parse JSON from model response:\n%s", text[:500])
    return None


# ── Prompt 1: Structured Resume Extraction ─────────────────────────────────────

EXTRACTION_PROMPT = """You are a professional resume parser. Extract structured information from the resume text below and return it as valid JSON only — no explanation, no markdown fences.

Return EXACTLY this JSON structure:
{{
  "name": "full name or null",
  "email": "email or null",
  "phone": "phone number or null",
  "skills": ["skill1", "skill2"],
  "experience": [
    {{
      "company": "company name",
      "role": "job title",
      "duration": "e.g. Jan 2021 - Mar 2023",
      "description": "brief description of responsibilities"
    }}
  ],
  "education": [
    {{
      "degree": "degree name",
      "institution": "university/college",
      "year": "graduation year or period"
    }}
  ],
  "total_experience_years": 3.5
}}

Resume Text:
{resume_text}
"""


async def extract_resume_data(resume_text: str) -> Optional[Dict[str, Any]]:
    """
    Use Gemini to extract structured data from raw resume text.
    Returns a dict matching ParsedResumeData or None on failure.
    """
    if not GEMINI_API_KEY:
        return _fallback_extraction(resume_text)

    prompt = EXTRACTION_PROMPT.format(resume_text=resume_text[:8000])
    raw = _generate(prompt)
    if raw:
        data = _safe_parse_json(raw)
        if data:
            data.setdefault("skills", [])
            data.setdefault("experience", [])
            data.setdefault("education", [])
            return data
    return _fallback_extraction(resume_text)


def _fallback_extraction(text: str) -> Dict[str, Any]:
    """Basic regex-based extraction when Gemini is unavailable."""
    email_match = re.search(r"[\w.+-]+@[\w-]+\.[a-zA-Z]{2,}", text)
    phone_match = re.search(r"[\+\(]?[\d\s\-\(\)]{7,15}", text)
    return {
        "name": None,
        "email": email_match.group(0) if email_match else None,
        "phone": phone_match.group(0).strip() if phone_match else None,
        "skills": [],
        "experience": [],
        "education": [],
        "total_experience_years": None,
    }


# ── Prompt 2: Match Scoring ─────────────────────────────────────────────────────

SCORING_PROMPT = """You are an expert technical recruiter performing a structured candidate evaluation.

Job Description:
{job_description}

Candidate Resume:
Name: {name}
Skills: {skills}
Experience: {experience}
Education: {education}
Total Experience: {total_experience_years} years

Evaluate this candidate against the job description and return ONLY valid JSON (no markdown, no explanation):
{{
  "score": <integer 1-10>,
  "summary": "2-3 sentence overall assessment",
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "gaps": ["gap 1", "gap 2"],
  "skills_match_percentage": <integer 0-100>,
  "recommendation": "Strongly Recommend | Recommend | Maybe | Not Recommended"
}}

Scoring guide:
9-10: Exceptional match, almost all requirements met
7-8:  Strong match, most requirements met
5-6:  Moderate match, some key requirements missing
3-4:  Weak match, significant gaps
1-2:  Poor match, fundamentally misaligned
"""


async def score_candidate(
    parsed_data: Dict[str, Any],
    job_description: str,
) -> Optional[Dict[str, Any]]:
    """
    Use Gemini to score how well a candidate matches a job description.
    Returns scoring dict or a default low-score dict on failure.
    """
    if not GEMINI_API_KEY:
        return _default_score()

    prompt = SCORING_PROMPT.format(
        job_description=job_description[:3000],
        name=parsed_data.get("name", "Unknown"),
        skills=", ".join(parsed_data.get("skills", [])) or "Not specified",
        experience=json.dumps(parsed_data.get("experience", []), indent=2)[:2000],
        education=json.dumps(parsed_data.get("education", []), indent=2)[:500],
        total_experience_years=parsed_data.get("total_experience_years") or "Unknown",
    )

    raw = _generate(prompt)
    if raw:
        result = _safe_parse_json(raw)
        if result and "score" in result:
            result["score"] = max(1, min(10, int(result["score"])))
            result.setdefault("strengths", [])
            result.setdefault("gaps", [])
            result.setdefault("skills_match_percentage", 0)
            return result

    return _default_score()


def _default_score() -> Dict[str, Any]:
    return {
        "score": 1,
        "summary": "Unable to score — Gemini API not configured.",
        "strengths": [],
        "gaps": ["GEMINI_API_KEY not set in .env"],
        "skills_match_percentage": 0,
        "recommendation": "Not Recommended",
    }
