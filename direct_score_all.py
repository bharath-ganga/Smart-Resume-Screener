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

# Fetch Job 2
cur.execute("SELECT description, title FROM job_descriptions WHERE id = 2")
jd_row = cur.fetchone()
job_desc = jd_row[0]
job_title = jd_row[1]

# Fetch All Candidates
cur.execute("SELECT id, name, filename, skills, experience, education, total_experience_years FROM candidates")
candidates = cur.fetchall()

print(f"Direct Gemini Scoring for {len(candidates)} candidates against '{job_title}'...\n")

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
    try:
        response = client.models.generate_content(
            model="gemini-3.5-flash",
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
                
                # Upsert into DB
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
                print(f"  -> {status_str} | Score: {score}/10 ({skills_match_percentage}%) | Rec: {recommendation}")
            else:
                print("  -> Could not parse valid JSON from response")
    except Exception as e:
        print(f"  -> Error scoring {c_name}: {e}")
        
    time.sleep(1.0)

print("\n--- ALL CANDIDATES DIRECTLY EVALUATED AND SAVED TO DB ---")
