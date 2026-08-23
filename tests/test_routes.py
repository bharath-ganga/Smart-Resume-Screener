"""
tests/test_routes.py — Integration tests for Flask routes and upload flow.
"""
import io
import os
import pytest

SAMPLE_DIR = os.path.join(os.path.dirname(__file__), "sample_data")
SAMPLE_JD  = open(os.path.join(SAMPLE_DIR, "sample_jd.txt")).read()


def _sample_resume_bytes(filename="sample_resume_1.txt"):
    path = os.path.join(SAMPLE_DIR, filename)
    with open(path, "rb") as f:
        return f.read()


# ── Index page ─────────────────────────────────────────────────────────────────

def test_index_page_loads(client):
    """GET / should return 200 with the upload form."""
    res = client.get("/")
    assert res.status_code == 200
    assert b"SmartScreen" in res.data or b"job_description" in res.data


# ── Dashboard ─────────────────────────────────────────────────────────────────

def test_dashboard_empty(client):
    """GET /dashboard should return 200 even with no sessions."""
    res = client.get("/dashboard")
    assert res.status_code == 200


# ── Upload: validation errors ─────────────────────────────────────────────────

def test_upload_empty_jd_returns_400(client):
    """Upload with empty JD should fail."""
    data = {
        "job_description": "",
    }
    data["resumes[]"] = (io.BytesIO(b"resume content"), "resume.txt")
    res = client.post("/upload",
        data=data,
        content_type="multipart/form-data",
        headers={"X-Requested-With": "XMLHttpRequest"}
    )
    assert res.status_code == 400
    json_data = res.get_json()
    assert "error" in json_data


def test_upload_no_files_returns_400(client):
    """Upload with no resume files should fail."""
    data = {"job_description": "Senior Python Developer needed"}
    res = client.post("/upload",
        data=data,
        content_type="multipart/form-data",
        headers={"X-Requested-With": "XMLHttpRequest"}
    )
    assert res.status_code == 400
    json_data = res.get_json()
    assert "error" in json_data


def test_upload_invalid_file_type(client):
    """Uploading a .docx file should fail."""
    data = {
        "job_description": SAMPLE_JD,
        "resumes[]": (io.BytesIO(b"fake docx"), "resume.docx"),
    }
    res = client.post("/upload",
        data=data,
        content_type="multipart/form-data",
        headers={"X-Requested-With": "XMLHttpRequest"}
    )
    assert res.status_code == 400


# ── Upload: success (demo mode) ───────────────────────────────────────────────

def test_upload_success_demo_mode(client):
    """Upload with valid TXT resume in demo mode should succeed."""
    resume_bytes = _sample_resume_bytes("sample_resume_1.txt")
    data = {
        "job_description": SAMPLE_JD,
        "resumes[]": (io.BytesIO(resume_bytes), "sample_resume_1.txt"),
    }
    res = client.post("/upload",
        data=data,
        content_type="multipart/form-data",
        headers={"X-Requested-With": "XMLHttpRequest"}
    )
    assert res.status_code == 200
    json_data = res.get_json()
    assert "jd_id" in json_data
    assert json_data["jd_id"] is not None


def test_upload_multiple_resumes(client):
    """Upload with multiple resumes should return all results."""
    r1 = _sample_resume_bytes("sample_resume_1.txt")
    r2 = _sample_resume_bytes("sample_resume_2.txt")
    data = {
        "job_description": SAMPLE_JD,
        "resumes[]": [
            (io.BytesIO(r1), "resume1.txt"),
            (io.BytesIO(r2), "resume2.txt"),
        ],
    }
    res = client.post("/upload",
        data=data,
        content_type="multipart/form-data",
        headers={"X-Requested-With": "XMLHttpRequest"}
    )
    assert res.status_code == 200
    json_data = res.get_json()
    assert len(json_data["results"]) == 2


# ── Dashboard after upload ─────────────────────────────────────────────────────

def test_dashboard_after_upload(client):
    """Dashboard for a valid JD ID should render candidates."""
    resume_bytes = _sample_resume_bytes()
    upload_data = {
        "job_description": SAMPLE_JD,
        "resumes[]": (io.BytesIO(resume_bytes), "test_resume.txt"),
    }
    up_res = client.post("/upload",
        data=upload_data,
        content_type="multipart/form-data",
        headers={"X-Requested-With": "XMLHttpRequest"}
    )
    jd_id = up_res.get_json()["jd_id"]

    dash_res = client.get(f"/dashboard/{jd_id}")
    assert dash_res.status_code == 200


# ── API routes ─────────────────────────────────────────────────────────────────

def test_api_demo_mode(client):
    """GET /api/demo-mode should return demo_mode status."""
    res = client.get("/api/demo-mode")
    assert res.status_code == 200
    data = res.get_json()
    assert "demo_mode" in data
    assert data["demo_mode"] is True  # testing config enables demo mode


def test_api_sessions_empty(client):
    """GET /api/sessions should return empty list initially."""
    res = client.get("/api/sessions")
    assert res.status_code == 200
    assert res.get_json() == []


def test_api_candidates_after_upload(client):
    """GET /api/candidates?jd_id=X should return analyzed candidates."""
    resume_bytes = _sample_resume_bytes()
    upload_data = {
        "job_description": SAMPLE_JD,
        "resumes[]": (io.BytesIO(resume_bytes), "api_test.txt"),
    }
    up_res = client.post("/upload",
        data=upload_data,
        content_type="multipart/form-data",
        headers={"X-Requested-With": "XMLHttpRequest"}
    )
    jd_id = up_res.get_json()["jd_id"]

    res = client.get(f"/api/candidates?jd_id={jd_id}")
    assert res.status_code == 200
    candidates = res.get_json()
    assert len(candidates) >= 1
    assert "overall_score" in candidates[0]
