import glob
import os
import time
import requests

files = sorted(glob.glob("fake_resumes/*.txt"))
print(f"Found {len(files)} files to upload")

for fpath in files:
    fname = os.path.basename(fpath)
    with open(fpath, "rb") as f:
        print(f"Uploading {fname}...")
        res = requests.post(
            "http://127.0.0.1:8000/api/upload-resume",
            files={"file": (fname, f, "text/plain")}
        )
        if res.status_code == 201:
            data = res.json()
            name = data.get("name") or fname
            cid = data.get("id")
            exp = data.get("total_experience_years")
            skills_count = len(data.get("skills", []))
            print(f"  -> Uploaded: {name} (ID: {cid}) | Exp: {exp}y | Skills parsed: {skills_count}")
        else:
            print(f"  -> Failed ({res.status_code}): {res.text}")
    time.sleep(0.5)

print("\nFinished uploading all fake resumes.")
