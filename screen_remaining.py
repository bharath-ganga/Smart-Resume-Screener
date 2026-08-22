import sqlite3
import time
import requests

conn = sqlite3.connect("backend/resume_screener.db")
cur = conn.cursor()

# Get all candidate IDs
cur.execute("SELECT id, name FROM candidates")
all_candidates = cur.fetchall()

# Get already screened candidate IDs for job_id = 2
cur.execute("SELECT candidate_id FROM screenings WHERE job_id = 2")
screened_ids = {row[0] for row in cur.fetchall()}

print(f"Total candidates: {len(all_candidates)}")
print(f"Already screened for Job 2: {len(screened_ids)}")

for cid, name in all_candidates:
    if cid in screened_ids:
        print(f"Skipping {name} (already screened)")
        continue
    
    print(f"Screening {name} (ID: {cid})...")
    res = requests.post(
        "http://127.0.0.1:8000/api/screen",
        json={"job_id": 2, "candidate_ids": [cid], "threshold": 6},
        timeout=60
    )
    if res.status_code == 200:
        data = res.json()
        item = data["results"][0]
        print(f"  -> Score: {item['score']}/10 ({item.get('skills_match_percentage', 0)}%) | {item['recommendation']}")
    else:
        print(f"  -> Failed: {res.status_code} - {res.text}")
    time.sleep(1.5)

print("\nDone screening all candidates!")
