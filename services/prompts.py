"""
services/prompts.py — All LLM prompt templates used by the application.

Keeping prompts in one place makes them easy to audit, iterate on,
and explain in an interview/viva.

Each prompt function returns the system prompt and user message separately
so callers can pass them directly to the OpenAI chat completions API.
"""
import json


# ══════════════════════════════════════════════════════════════════════════════
# 1. RESUME EXTRACTION PROMPT
#    Extracts structured information from raw resume text.
# ══════════════════════════════════════════════════════════════════════════════

RESUME_EXTRACTION_SYSTEM = """You are an expert resume parser. Your task is to extract structured information from raw resume text.

IMPORTANT RULES:
- Extract ONLY information that is explicitly present in the resume text.
- Do NOT invent, guess, or hallucinate any details.
- If a field is not found, use an empty string "" or empty list [] as appropriate.
- Return ONLY valid JSON — no markdown, no explanation, no code blocks.
- Skills should be a flat list of individual skill names (not sentences).
- Education entries should be objects with keys: degree, institution, year, gpa (if present).
- Experience entries should be objects with keys: title, company, duration, description.
- Project entries should be objects with keys: name, description, technologies.
"""

RESUME_EXTRACTION_SCHEMA = {
    "name": "string — full name of the candidate",
    "email": "string — email address or empty string",
    "phone": "string — phone number or empty string",
    "skills": ["list of individual skill strings"],
    "education": [
        {
            "degree": "string",
            "institution": "string",
            "year": "string",
            "gpa": "string or empty"
        }
    ],
    "experience": [
        {
            "title": "string",
            "company": "string",
            "duration": "string",
            "description": "string"
        }
    ],
    "projects": [
        {
            "name": "string",
            "description": "string",
            "technologies": ["list of tech strings"]
        }
    ]
}


def resume_extraction_prompt(resume_text: str) -> tuple[str, str]:
    """
    Build the resume extraction prompt.

    Returns
    -------
    (system_message, user_message)
    """
    schema_str = json.dumps(RESUME_EXTRACTION_SCHEMA, indent=2)
    user_message = f"""Please extract structured information from the following resume text.

Return a JSON object that matches this exact schema:
{schema_str}

Resume text:
---
{resume_text}
---

Return ONLY the JSON object. No markdown, no explanation."""
    return RESUME_EXTRACTION_SYSTEM, user_message


# ══════════════════════════════════════════════════════════════════════════════
# 2. JOB DESCRIPTION PARSING PROMPT
#    Extracts structured requirements from a raw job description.
# ══════════════════════════════════════════════════════════════════════════════

JD_PARSING_SYSTEM = """You are an expert HR analyst. Your task is to extract structured hiring requirements from a job description.

IMPORTANT RULES:
- Extract ONLY information explicitly stated in the job description.
- Do NOT add requirements that are not mentioned.
- Return ONLY valid JSON — no markdown, no explanation, no code blocks.
- Skills should be individual skill strings, not sentences.
"""

JD_PARSING_SCHEMA = {
    "title": "string — job title",
    "required_skills": ["list of required skill strings"],
    "preferred_skills": ["list of nice-to-have skill strings"],
    "experience_requirements": "string — years/level of experience required",
    "education_requirements": "string — education level or field required"
}


def jd_parsing_prompt(jd_text: str) -> tuple[str, str]:
    """
    Build the job description parsing prompt.

    Returns
    -------
    (system_message, user_message)
    """
    schema_str = json.dumps(JD_PARSING_SCHEMA, indent=2)
    user_message = f"""Please extract structured hiring requirements from the following job description.

Return a JSON object that matches this exact schema:
{schema_str}

Job description:
---
{jd_text}
---

Return ONLY the JSON object. No markdown, no explanation."""
    return JD_PARSING_SYSTEM, user_message


# ══════════════════════════════════════════════════════════════════════════════
# 3. RESUME vs JD MATCHING PROMPT
#    Semantically compares a parsed resume against parsed JD requirements.
#    Returns structured scoring with qualitative reasoning.
# ══════════════════════════════════════════════════════════════════════════════

MATCHING_SYSTEM = """You are an expert technical recruiter with deep experience evaluating candidates against job requirements.

Your task is to analyze a candidate's resume against a job description and produce a structured evaluation.

SCORING METHODOLOGY:
You will produce five component scores (each 0-100):
- skills_score: How well the candidate's skills match required + preferred skills (semantic, not just keyword)
- experience_score: Relevance and depth of work experience to the role
- projects_score: Relevance and quality of projects to the role
- education_score: How well education meets the requirements
- semantic_score: Overall holistic fit — communication of impact, seniority signals, domain relevance

IMPORTANT RULES:
- Be objective and evidence-based. Only reference things actually in the resume.
- Do NOT fabricate or assume skills/experience not mentioned.
- matched_skills: skills present in the resume that are relevant to the JD (use JD terminology where possible)
- missing_skills: important skills from the JD NOT present in the resume
- strengths: 2-4 specific, concrete strengths relevant to this role
- weaknesses: 2-4 specific gaps or concerns for this role
- recommendation must be exactly one of: "Shortlisted", "Review", "Not Recommended"
  - Shortlisted: score >= 70, strong overall fit
  - Review: score 45-69, some strengths but notable gaps
  - Not Recommended: score < 45, significant misalignment
- justification: 2-4 sentences explaining the recommendation with specific evidence
- Return ONLY valid JSON — no markdown, no explanation, no code blocks.
"""

MATCHING_SCHEMA = {
    "skills_score": "number 0-100",
    "experience_score": "number 0-100",
    "projects_score": "number 0-100",
    "education_score": "number 0-100",
    "semantic_score": "number 0-100",
    "matched_skills": ["list of skill strings found in resume relevant to JD"],
    "missing_skills": ["list of important JD skills NOT in resume"],
    "strengths": ["list of 2-4 specific strength strings"],
    "weaknesses": ["list of 2-4 specific weakness/gap strings"],
    "recommendation": "exactly one of: Shortlisted | Review | Not Recommended",
    "justification": "string — 2-4 sentence qualitative explanation"
}


def matching_prompt(parsed_resume: dict, parsed_jd: dict) -> tuple[str, str]:
    """
    Build the resume-vs-JD matching prompt.

    Parameters
    ----------
    parsed_resume : dict
        Structured resume data (from resume_parser).
    parsed_jd : dict
        Structured JD data (from jd_parser).

    Returns
    -------
    (system_message, user_message)
    """
    schema_str = json.dumps(MATCHING_SCHEMA, indent=2)
    resume_str = json.dumps(parsed_resume, indent=2)
    jd_str = json.dumps(parsed_jd, indent=2)

    user_message = f"""Evaluate this candidate against the job description.

JOB DESCRIPTION (structured):
{jd_str}

CANDIDATE RESUME (structured):
{resume_str}

Return a JSON object matching this exact schema:
{schema_str}

Return ONLY the JSON object. No markdown, no explanation."""
    return MATCHING_SYSTEM, user_message
