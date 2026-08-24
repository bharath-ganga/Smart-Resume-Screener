# 🚀 SmartScreenAI — Smart Resume Screener

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://frontend-alpha-eight-95.vercel.app/)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.0-000000?style=for-the-badge&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)

> **AI-powered resume screening and candidate ranking for modern recruiters.**
>
> 🌐 **Live Demo:** [https://frontend-alpha-eight-95.vercel.app/](https://frontend-alpha-eight-95.vercel.app/)
>
> Upload resumes and a job description. The system extracts structured data, runs semantic LLM matching, scores every candidate, and presents ranked results in a polished recruiter dashboard.

---

## 📸 Demo

🌐 **Live Application:** [https://frontend-alpha-eight-95.vercel.app/](https://frontend-alpha-eight-95.vercel.app/)

| Landing Page | Dashboard | Candidate Detail |
|---|---|---|
| Upload JD + resumes | Ranked candidate table | Full AI analysis |

**Try it live online** or **run locally in demo mode** (no API key needed — uses realistic mock data).

---

## ✨ Features

- **PDF & TXT Resume Parsing** — PyMuPDF extracts text from uploaded PDFs
- **Structured Extraction** — LLM parses resumes into name, email, skills, education, experience, projects
- **JD Parsing** — LLM extracts required/preferred skills, experience/education requirements
- **Semantic Matching** — LLM compares candidate to JD with qualitative reasoning
- **Transparent Scoring** — Weighted 0–100 score with component breakdown
- **Ranked Dashboard** — Sort, search, and filter candidates
- **Candidate Detail Page** — Score rings, skill pills, experience timeline, AI justification
- **Demo Mode** — Runs without an API key using pre-baked mock responses
- **REST API** — JSON endpoints for all data
- **SQLite Database** — Persistent storage via SQLAlchemy ORM
- **Responsive UI** — Premium dark theme, works on all screen sizes

---

## 🏗️ Architecture

```
Browser (HTML/CSS/JS)
        │
        ▼
Flask Application (app.py)
        │
    ┌───┴─────────────────┐
    │                     │
  Routes               Services
  ├── main.py           ├── pdf_parser.py   (PyMuPDF)
  ├── upload.py         ├── resume_parser.py (LLM)
  └── api.py            ├── jd_parser.py    (LLM)
                        ├── matcher.py      (LLM + scoring)
                        ├── prompts.py      (all LLM prompts)
                        ├── llm_client.py   (OpenAI client)
                        └── mock_responses.py (demo mode)
        │
    SQLAlchemy ORM
        │
    SQLite Database
    ├── job_descriptions
    └── candidates
```

### Request Flow

```
Recruiter uploads JD + PDFs
          │
          ▼
1. Validate inputs (JD text, file types, file sizes)
          │
          ▼
2. Parse JD → LLM extracts: title, required_skills, preferred_skills,
             experience/education requirements
          │
          ▼  (for each resume)
3. Extract text from PDF/TXT (PyMuPDF)
          │
          ▼
4. Parse resume → LLM extracts: name, email, skills, education,
                  experience, projects
          │
          ▼
5. Match resume vs JD → LLM returns: component scores, matched/missing
                         skills, strengths, weaknesses, recommendation, justification
          │
          ▼
6. Compute weighted overall score (see Scoring section)
          │
          ▼
7. Persist to SQLite → Redirect to dashboard
```

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.10+, Flask 3.0 |
| Database | SQLite + SQLAlchemy 2.0 |
| PDF Extraction | PyMuPDF (fitz) 1.24 |
| LLM Integration | OpenAI Python SDK (OpenAI-compatible) |
| Frontend | Vanilla HTML5, CSS3, JavaScript |
| Environment | python-dotenv |
| Testing | pytest, pytest-flask |

---

## 📂 Folder Structure

```
smart-resume-screener/
├── app.py                      # Flask app factory
├── config.py                   # Config classes (dev/prod/test)
├── requirements.txt
├── .env.example
├── .env                        # Your local secrets (never commit)
├── .gitignore
├── README.md
│
├── database/
│   └── __init__.py             # Shared SQLAlchemy db instance
│
├── models/
│   ├── candidate.py            # Candidate SQLAlchemy model
│   └── job_description.py      # JobDescription model
│
├── services/
│   ├── pdf_parser.py           # PyMuPDF text extraction
│   ├── resume_parser.py        # LLM resume extraction
│   ├── jd_parser.py            # LLM JD parsing
│   ├── matcher.py              # Semantic matching + scoring
│   ├── prompts.py              # All LLM prompt templates
│   ├── llm_client.py           # OpenAI client wrapper
│   └── mock_responses.py       # Demo mode mock data
│
├── routes/
│   ├── main.py                 # Page routes (dashboard, detail)
│   ├── upload.py               # Upload & analysis pipeline
│   └── api.py                  # REST JSON API
│
├── templates/
│   ├── base.html               # Base layout with navbar
│   ├── index.html              # Landing / upload page
│   ├── dashboard.html          # Recruiter dashboard
│   └── candidate.html          # Candidate detail page
│
├── static/
│   ├── css/style.css           # Premium dark theme
│   └── js/
│       ├── upload.js           # Drag-and-drop upload
│       └── dashboard.js        # Search/filter/sort
│
├── uploads/                    # Uploaded files (gitignored)
│
└── tests/
    ├── conftest.py
    ├── test_pdf_parser.py
    ├── test_resume_parser.py
    ├── test_matcher.py
    ├── test_routes.py
    ├── test_llm_client.py
    └── sample_data/
        ├── sample_resume_1.txt  (ML Engineer)
        ├── sample_resume_2.txt  (Full Stack Dev)
        ├── sample_resume_3.txt  (Java Backend Engineer)
        └── sample_jd.txt        (Senior ML Engineer JD)
```

---

## ⚙️ Installation

### Prerequisites

- Python 3.10 or higher
- pip

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/bharath-ganga/Smart-Resume-Screener.git
cd Smart-Resume-Screener

# 2. Create and activate a virtual environment (recommended)
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure environment variables
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY
# Or leave DEMO_MODE=1 to run without an API key

# 5. Run the application
python app.py
# App starts at http://localhost:5000
```

---

## 🔐 Environment Variables

| Variable | Required | Description |
|---|---|---|
| `OPENAI_API_KEY` | Yes (unless demo mode) | Your OpenAI or compatible API key |
| `LLM_MODEL` | No | Model name (default: `gpt-4o`) |
| `OPENAI_BASE_URL` | No | Custom base URL for OpenAI-compatible providers |
| `FLASK_ENV` | No | `development` or `production` |
| `SECRET_KEY` | Yes (production) | Flask session secret key |
| `MAX_CONTENT_LENGTH` | No | Max upload size in bytes (default: 16 MB) |
| `DEMO_MODE` | No | Set to `1` to bypass LLM calls with mock data |

**OpenAI-Compatible Providers:**

```bash
# Groq
OPENAI_API_KEY=your_groq_key
OPENAI_BASE_URL=https://api.groq.com/openai/v1
LLM_MODEL=llama-3.1-70b-versatile

# Ollama (local)
OPENAI_API_KEY=ollama
OPENAI_BASE_URL=http://localhost:11434/v1
LLM_MODEL=llama3.2
```

---

## 🚀 Deployment to Vercel

The application is configured for seamless deployment on **Vercel** as a Python Serverless WSGI Application.

* **Live Demo URL:** [https://frontend-alpha-eight-95.vercel.app/](https://frontend-alpha-eight-95.vercel.app/)

### Deploying Your Own Instance

1. **Push to GitHub / GitLab**:
   ```bash
   git add .
   git commit -m "Deploy to Vercel"
   git push origin main
   ```

2. **Import to Vercel**:
   - Go to [vercel.com](https://vercel.com) and click **"Add New..."** > **"Project"**.
   - Select your repository and import it.

3. **Configure Environment Variables in Vercel Dashboard**:
   - `OPENAI_API_KEY`: *(Your OpenAI API Key)*
   - `DEMO_MODE`: `0` (or `1` for zero-key mock demo)
   - `SECRET_KEY`: *(A random secure string)*
   - `FLASK_ENV`: `production`
   - `DATABASE_URL`: *(Optional: Neon/Supabase PostgreSQL connection string for persistent cloud storage)*

4. **Click Deploy**:
   Vercel will automatically build the Python runtime using `vercel.json` and `api/index.py`.

---

## 🤖 How the AI Matching Works

### Step 1: Resume Extraction

The LLM receives the raw resume text and returns structured JSON:

```json
{
  "name": "Alex Johnson",
  "email": "alex@email.com",
  "phone": "+1-555-0101",
  "skills": ["Python", "TensorFlow", "Docker"],
  "education": [{"degree": "B.Sc. CS", "institution": "MIT", "year": "2020", "gpa": "3.8"}],
  "experience": [{"title": "ML Engineer", "company": "DataTech", "duration": "2021–Present", "description": "..."}],
  "projects": [{"name": "Fraud Detection", "description": "...", "technologies": ["Python", "Kafka"]}]
}
```

### Step 2: JD Parsing

The LLM parses the job description:

```json
{
  "title": "Senior ML Engineer",
  "required_skills": ["Python", "TensorFlow", "Docker", "AWS"],
  "preferred_skills": ["FastAPI", "Kubernetes"],
  "experience_requirements": "3+ years production ML",
  "education_requirements": "Bachelor's in CS or related"
}
```

### Step 3: Semantic Matching

The LLM evaluates the candidate against the JD with full context of both:

```json
{
  "skills_score": 85,
  "experience_score": 78,
  "projects_score": 82,
  "education_score": 90,
  "semantic_score": 80,
  "matched_skills": ["Python", "TensorFlow", "Docker"],
  "missing_skills": ["Kubernetes"],
  "strengths": ["Strong production ML background"],
  "weaknesses": ["Limited container orchestration experience"],
  "recommendation": "Shortlisted",
  "justification": "Alex demonstrates strong alignment..."
}
```

**Key difference from keyword matching:** The LLM understands that "ML pipelines" relates to "production ML experience", that "PyTorch" is similar to "TensorFlow", and can reason about overall fit holistically.

---

## 📊 Scoring Methodology

| Component | Weight | What It Measures |
|---|---|---|
| Technical Skills | **40%** | Match between candidate skills and JD required/preferred skills |
| Relevant Experience | **25%** | Relevance and depth of work experience to the role |
| Projects | **15%** | Quality and relevance of project portfolio |
| Education | **10%** | How well education meets stated requirements |
| Semantic Fit | **10%** | Holistic AI assessment — seniority signals, domain fit |

**Overall Score = Σ(component_score × weight)**

**Recommendation thresholds:**
- 🟢 **Shortlisted**: score ≥ 70
- 🟡 **Review**: score 45–69
- 🔴 **Not Recommended**: score < 45

---

## 💬 LLM Prompts

All prompts are in [`services/prompts.py`](services/prompts.py).

### Resume Extraction Prompt

```
You are an expert resume parser. Extract structured information from raw resume text.

RULES:
- Extract ONLY information explicitly present in the resume.
- Do NOT invent or guess any details.
- Return ONLY valid JSON.
```

### Matching Prompt

```
You are an expert technical recruiter.

SCORING:
- skills_score: Semantic skill match (not just keywords)
- experience_score: Relevance and depth of experience
- projects_score: Relevance of projects
- education_score: Education fit
- semantic_score: Holistic job fit

Return JSON with scores, matched/missing skills, strengths, weaknesses,
recommendation (Shortlisted/Review/Not Recommended), and justification.
```

---

## 🗄️ Database Design

### `job_descriptions` table

| Column | Type | Description |
|---|---|---|
| id | INTEGER PK | Auto-increment |
| title | VARCHAR(256) | Job title extracted by LLM |
| raw_text | TEXT | Original job description |
| required_skills_json | TEXT | JSON array of required skills |
| preferred_skills_json | TEXT | JSON array of preferred skills |
| experience_requirements | TEXT | Experience requirement string |
| education_requirements | TEXT | Education requirement string |
| created_at | DATETIME | Session creation timestamp |

### `candidates` table

| Column | Type | Description |
|---|---|---|
| id | INTEGER PK | Auto-increment |
| jd_id | INTEGER FK | Links to job_descriptions |
| filename | VARCHAR(256) | Original uploaded filename |
| extracted_text | TEXT | Raw text from PDF/TXT |
| name, email, phone | VARCHAR | Contact information |
| skills_json | TEXT | JSON array of extracted skills |
| education_json | TEXT | JSON array of education objects |
| experience_json | TEXT | JSON array of experience objects |
| projects_json | TEXT | JSON array of project objects |
| overall_score | FLOAT | Weighted match score (0–100) |
| skills_score, experience_score, … | FLOAT | Component scores |
| matched_skills_json | TEXT | Skills present in resume matching JD |
| missing_skills_json | TEXT | JD skills absent from resume |
| strengths_json | TEXT | AI-identified strengths |
| weaknesses_json | TEXT | AI-identified gaps |
| recommendation | VARCHAR(64) | Shortlisted / Review / Not Recommended |
| justification | TEXT | AI qualitative explanation |
| status | VARCHAR(32) | pending / analyzed / error |
| created_at | DATETIME | Analysis timestamp |

---

## 🌐 API Routes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Landing / upload page |
| POST | `/upload` | Upload JD + resumes, trigger analysis |
| GET | `/dashboard[/<jd_id>]` | Recruiter dashboard |
| GET | `/candidate/<id>` | Candidate detail page |
| GET | `/api/candidates` | List candidates (search/sort/filter) |
| GET | `/api/candidates/<id>` | Single candidate JSON |
| DELETE | `/api/candidates/<id>` | Delete a candidate |
| GET | `/api/sessions` | List all screening sessions |
| GET | `/api/sessions/<id>` | Single session JSON |
| DELETE | `/api/sessions/<id>` | Delete a session (cascades) |
| GET | `/api/demo-mode` | Demo mode status |

---

## 🧪 Testing

```bash
# Run all tests
pytest tests/ -v

# Run a specific test file
pytest tests/test_matcher.py -v

# With coverage
pytest tests/ --cov=. --cov-report=html
```

All tests use **demo mode** (in-memory SQLite, mock LLM responses) — no API key needed.

---

## 🎬 Demo Instructions (2–3 minute walkthrough)

> 💡 **Live Demo URL:** [https://frontend-alpha-eight-95.vercel.app/](https://frontend-alpha-eight-95.vercel.app/) (Instant access, no local setup required)

1. **Open the app** → Visit the [Live Demo](https://frontend-alpha-eight-95.vercel.app/) or run locally via `python app.py` (http://localhost:5000)
2. **Paste the sample JD** from `tests/sample_data/sample_jd.txt`
3. **Upload 2–3 sample resumes** from `tests/sample_data/`
4. **Watch the analysis overlay** — press submit and observe the animated processing screen
5. **Explore the dashboard** — ranked candidates, score rings, status badges
6. **Click a candidate** — show score breakdown bars, matched/missing skills, AI justification, experience timeline
7. **Use search/filter** — demonstrate live filtering by name or status
8. **Toggle the JD summary** — show parsed requirements from the original JD

### Demo with Your Own API Key

```bash
# Edit .env
OPENAI_API_KEY=sk-...
DEMO_MODE=0
```

Real LLM analysis will run — parsing and matching take ~5–15 seconds per resume.

---

## 🔮 Future Improvements

- [ ] Batch re-analysis when JD changes
- [ ] Export candidates to CSV/PDF
- [ ] Email notification when screening completes
- [ ] Custom scoring weight configuration in the UI
- [ ] Multi-language resume support
- [ ] ATS integration (Greenhouse, Lever, Workday)
- [ ] Resume anonymisation for bias reduction
- [ ] Vector similarity pre-filtering before LLM (cost optimisation)
- [ ] Candidate comparison side-by-side view
- [ ] Admin interface for managing sessions

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

*Built with ❤️ using Flask, SQLAlchemy, PyMuPDF, and OpenAI-compatible LLMs.*
