import asyncio
import json
import sqlite3
import sys
import time

sys.path.insert(0, "backend")
from google import genai
from config import GEMINI_API_KEY
from services.gemini_service import SCORING_PROMPT, _safe_parse_json

client = genai.Client(api_key=GEMINI_API_KEY)

conn = sqlite3.connect("backend/resume_screener.db")
cur = conn.cursor()

cur.execute("SELECT description, title FROM job_descriptions WHERE id = 2")
jd_row = cur.fetchone()
job_desc = jd_row[0]
job_title = jd_row[1]

cur.execute("SELECT id, name, filename, skills, experience, education, total_experience_years FROM candidates")
candidates = cur.fetchall()

MODELS = [
    "gemini-3.1-flash-lite",
    "gemini-3.5-flash-lite",
    "gemini-flash-lite-latest",
    "gemini-3.5-flash",
    "gemini-3.7-flash",
]

print(f"Robust AI Screening for {len(candidates)} candidates against '{job_title}'...\n")

for c in candidates:
    cid, name, fname, skills_json, exp_json, edu_json, total_exp = c
    c_name = name or fname
    skills = json.loads(skills_json or "[]")
    experience = json.loads(exp_json or "[]")
    education = json.loads(edu_json or "[]")
    
    prompt = SCORING_PROMPT.format(
        job_description=job_desc[:3000],
        name=c_name,
        skills=", ".join(skills) if skills else "Not specified",
        experience=json.dumps(experience, indent=2)[:2000],
        education=json.dumps(education, indent=2)[:500],
        total_experience_years=total_exp or "Unknown",
    )
    
    print(f"Evaluating: {c_name} (ID: {cid})...")
    scored = False
    
    for model_name in MODELS:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=prompt,
            )
            if response and response.text:
                parsed = _safe_parse_json(response.text)
                if parsed and "score" in parsed:
                    score = max(1, min(10, int(parsed["score"])))
                    summary = parsed.get("summary", "")
                    strengths = parsed.get("strengths", [])
                    gaps = parsed.get("gaps", [])
                    skills_match_percentage = parsed.get("skills_match_percentage", 0)
                    recommendation = parsed.get("recommendation", "Not Recommended")
                    shortlisted = 1 if score >= 6 else 0
                    
                    cur.execute("""
                        INSERT INTO screenings (job_id, candidate_id, score, summary, strengths, gaps,
                                               skills_match_percentage, recommendation, shortlisted, screened_at)
                        VALUES (2, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
                        ON CONFLICT(job_id, candidate_id) DO UPDATE SET
                            score=excluded.score,
                            summary=excluded.summary,
                            strengths=excluded.strengths,
                            gaps=excluded.gaps,
                            skills_match_percentage=excluded.skills_match_percentage,
                            recommendation=excluded.recommendation,
                            shortlisted=excluded.shortlisted,
                            screened_at=datetime('now')
                    """, (cid, score, summary, json.dumps(strengths), json.dumps(gaps), skills_match_percentage, recommendation, shortlisted))
                    conn.commit()
                    
                    status_str = "✅ SHORTLISTED" if shortlisted else "❌ NOT SHORTLISTED"
                    print(f"  [Model: {model_name}] -> {status_str} | Score: {score}/10 ({skills_match_percentage}%) | Rec: {recommendation}")
                    scored = True
                    break
        except Exception as e:
            time.sleep(1.0)
            continue
            
    if not scored:
        print(f"  [WARNING] All models failed for {c_name}")
        
    time.sleep(2.5)

print("\n--- ALL CANDIDATES DIRECTLY EVALUATED AND SAVED TO DB ---")
