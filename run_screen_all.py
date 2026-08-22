import json
import requests

payload = {
    "job_id": 2,
    "candidate_ids": [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    "threshold": 6
}
print("Screening all 11 candidates against Spense Full Stack Engineer role with Gemini AI...")
res = requests.post("http://127.0.0.1:8000/api/screen", json=payload, timeout=300)
print(f"Response status: {res.status_code}")

if res.status_code == 200:
    data = res.json()
    print(f"\n==================================================")
    print(f" JOB: {data.get('job_title')}")
    print(f" Total Screened: {data.get('total_screened')} | Shortlisted: {data.get('shortlisted_count')}")
    print(f"==================================================\n")
    
    results = sorted(data["results"], key=lambda x: x["score"], reverse=True)
    for i, r in enumerate(results, 1):
        status_tag = "✅ SHORTLISTED" if r["shortlisted"] else "❌ REJECTED"
        name = r.get("candidate_name") or r.get("filename")
        score = r.get("score")
        pct = r.get("skills_match_percentage")
        rec = r.get("recommendation")
        
        print(f"#{i} {status_tag} | {name.upper()} | Score: {score}/10 ({pct}%) | Rec: {rec}")
        if r.get("strengths"):
            print(f"   💪 Strengths: {', '.join(r['strengths'][:3])}")
        if r.get("gaps"):
            print(f"   ⚠️  Gaps: {', '.join(r['gaps'][:3])}")
        print(f"   📝 Summary: {r.get('summary')}")
        print("-" * 80)
else:
    print(f"Error: {res.text}")
