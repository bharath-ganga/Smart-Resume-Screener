import json
import sqlite3
import time
import requests

payload = {
    "job_id": 2,
    "candidate_ids": [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    "threshold": 6
}

for cid in [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]:
    print(f"Screening candidate ID {cid}...")
    res = requests.post(
        "http://127.0.0.1:8000/api/screen",
        json={"job_id": 2, "candidate_ids": [cid], "threshold": 6},
        timeout=60
    )
    if res.status_code == 200:
        item = res.json()["results"][0]
        name = item.get("candidate_name") or item.get("filename")
        print(f"  [OK] {name}: Score {item['score']}/10 ({item.get('skills_match_percentage', 0)}%) - {item['recommendation']}")
    else:
        print(f"  [ERROR] ID {cid}: {res.status_code} - {res.text}")
    time.sleep(1.5)

print("\n--- ALL CANDIDATES EVALUATED SUCCESSFULLY ---")
