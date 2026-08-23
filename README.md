# 🧠 Smart Resume Screener

> AI-powered resume parsing and job matching using **Google Gemini**, **FastAPI**, **React + Vite**, and **SQLite**.

<div align="center">

![Python](https://img.shields.io/badge/Python-3.10%2B-blue?logo=python)
![FastAPI](https://img.shields.io/badge/FastAPI-0.111-green?logo=fastapi)
![React](https://img.shields.io/badge/React-18-blue?logo=react)
![Gemini](https://img.shields.io/badge/Google%20Gemini-AI-orange?logo=google)
![SQLite](https://img.shields.io/badge/SQLite-DB-lightgrey?logo=sqlite)
[![Author](https://img.shields.io/badge/Author-Bharath%20Ganga-blue.svg)](https://github.com/bharath-ganga)
[![GitHub](https://img.shields.io/badge/GitHub-Smart--Resume--Screener-black?logo=github)](https://github.com/bharath-ganga/Smart-Resume-Screener)

</div>

---

## 📋 Table of Contents

- [Features](#-features)
- [Architecture](#-architecture)
- [LLM Prompts](#-llm-prompts)
- [Quick Start](#-quick-start)
- [API Reference](#-api-reference)
- [Project Structure](#-project-structure)
- [Tech Stack](#️-tech-stack)
- [Author](#-author)
- [License](#-license)

---

## ✨ Features

| Feature | Description |
|---|---|
| 📄 **PDF / TXT Parsing** | Upload bulk resumes via drag-and-drop |
| 🤖 **Gemini Extraction** | Structured JSON: name, email, phone, skills, experience, education |
| 🎯 **Match Scoring** | 1–10 score with detailed justification per candidate |
| ✅ **Auto Shortlisting** | Configurable threshold (default ≥ 6/10) |
| 📊 **Ranked Dashboard** | Sortable, filterable results table with score gauges |
| 💾 **SQLite Storage** | All candidates & screenings persisted |
| 📥 **CSV Export** | One-click export of screening results |

---

## 🏗️ Architecture

```
┌─────────────────────────────────┐        ┌────────────────────────────┐
│   React + Vite Frontend         │◄──────►│   FastAPI Backend          │
│   (Port 5173)                   │  HTTP  │   (Port 8000)              │
│                                 │        │                            │
│  • Dashboard Overview           │        │  POST /api/upload-resume   │
│  • Job Description Input        │        │  POST /api/job-description │
│  • Bulk Resume Uploader         │        │  GET  /api/candidates      │
│  • Screening Workflow           │        │  POST /api/screen          │
│  • Ranked Results + Modal       │        │  GET  /api/stats           │
└─────────────────────────────────┘        └────────────┬───────────────┘
                                                        │
                              ┌─────────────────────────┼───────────────┐
                              │                         │               │
                     ┌────────▼──────┐       ┌──────────▼──────┐  ┌────▼────┐
                     │  pdfminer3    │       │ Google Gemini   │  │ SQLite  │
                     │  PDF Parser   │       │ gemini-1.5-flash│  │   DB    │
                     └───────────────┘       └─────────────────┘  └─────────┘
```

---

## 🤖 LLM Prompts

### Prompt 1 — Structured Resume Extraction

Used to extract structured data from raw resume text.

```
You are a professional resume parser. Extract structured information from the resume text below 
and return it as valid JSON only — no explanation, no markdown fences.

Return EXACTLY this JSON structure:
{
  "name": "full name or null",
  "email": "email or null",
  "phone": "phone number or null",
  "skills": ["skill1", "skill2"],
  "experience": [
    {
      "company": "company name",
      "role": "job title",
      "duration": "e.g. Jan 2021 - Mar 2023",
      "description": "brief description of responsibilities"
    }
  ],
  "education": [
    {
      "degree": "degree name",
      "institution": "university/college",
      "year": "graduation year or period"
    }
  ],
  "total_experience_years": 3.5
}

Resume Text: {resume_text}
```

### Prompt 2 — Candidate Match Scoring

Used to score candidate fit against a job description on a 1–10 scale.

```
You are an expert technical recruiter performing a structured candidate evaluation.

Job Description: {job_description}

Candidate Resume:
  Name: {name}
  Skills: {skills}
  Experience: {experience}
  Education: {education}
  Total Experience: {total_experience_years} years

Evaluate this candidate against the job description and return ONLY valid JSON:
{
  "score": <integer 1-10>,
  "summary": "2-3 sentence overall assessment",
  "strengths": ["strength 1", "strength 2", "strength 3"],
  "gaps": ["gap 1", "gap 2"],
  "skills_match_percentage": <integer 0-100>,
  "recommendation": "Strongly Recommend | Recommend | Maybe | Not Recommended"
}

Scoring guide:
  9-10: Exceptional match, almost all requirements met
  7-8:  Strong match, most requirements met
  5-6:  Moderate match, some key requirements missing
  3-4:  Weak match, significant gaps
  1-2:  Poor match, fundamentally misaligned
```

---

## 📊 Sample Screening Results & Benchmark

Below is an actual screening benchmark of **11 candidate resumes** screened against a **Full Stack Engineer** job description using Google Gemini:

| Rank | Candidate | Email | Score | Match % | Recommendation | Shortlisted | Summary |
|:---:|---|---|:---:|:---:|---|:---:|---|
| **1** | **Priya Sharma** | `priya.sharma.tech@email.com` | **10/10** | 100% | ⭐ Strongly Recommend | ✅ YES | Lead engineer with 4.5+ yrs in React, Svelte, Node.js, SQL/NoSQL & TDD (88% coverage). |
| **2** | **Vikram Patel** | `vikram.patel.code@email.com` | **8/10** | 85% | 👍 Recommend | ✅ YES | 2 yrs direct experience in React, Node.js, Express & MongoDB with REST API development. |
| **3** | **Arjun Mehta** | `arjun.mehta.dev@email.com` | **8/10** | 95% | 👍 Recommend | ✅ YES | Strong junior full-stack developer with React, Node.js, MySQL, MongoDB, and Jest/TDD. |
| **4** | **Rohan Verma** | `rohan.verma.ui@email.com` | **7/10** | 78% | 👍 Recommend | ✅ YES | Exceptional frontend specialist (React, Svelte, Vue, Next.js, TDD, Lighthouse 96). |
| **5** | **Ananya Iyer** | `ananya.iyer.dev@email.com` | **7/10** | 75% | 👍 Recommend | ✅ YES | High-performing backend specialist (4 yrs Node.js, MySQL/MongoDB optimization, TDD). |
| **6** | **Rahul Joshi** | `rahul.joshi.dev@email.com` | **4/10** | 40% | 🤔 Maybe | ❌ NO | Entry-level frontend intern with React/Git; lacks backend Node.js, MongoDB & TDD. |
| **7** | **Sneha Reddy** | `sneha.reddy.enterprise@email.com` | **3/10** | 30% | 🚫 Not Recommended | ❌ NO | Java/Spring backend engineer; lacks Node.js and modern frontend frameworks. |
| **8** | **Sameer Khan** | `sameer.khan.qa@email.com` | **3/10** | 35% | 🚫 Not Recommended | ❌ NO | QA Automation Engineer with testing expertise; lacks core full-stack dev experience. |
| **9** | **Kavita Desai** | `kavita.desai.ai@email.com` | **3/10** | 25% | 🚫 Not Recommended | ❌ NO | ML/Data Science specialist; skillset misaligned with web application full-stack stack. |
| **10** | **Divya Menon** | `divya.menon.app@email.com` | **3/10** | 25% | 🚫 Not Recommended | ❌ NO | Mobile developer (MVVM/Clean Architecture); lacks web full-stack technologies. |
| **11** | **Aditya Nair** | `aditya.nair.cloud@email.com` | **3/10** | 25% | 🚫 Not Recommended | ❌ NO | DevOps & Cloud Infrastructure specialist; lacks application-level development stack. |

> 📥 Download the complete raw CSV dataset with full strengths & gaps analysis: [`sample_screening_results.csv`](sample_screening_results.csv)

---

## 🚀 Quick Start

### Prerequisites

- Python 3.10+
- Node.js 18+
- Google Gemini API Key → [Get it free here](https://aistudio.google.com/app/apikey)

### 1. Clone

```bash
git clone https://github.com/bharath-ganga/Smart-Resume-Screener.git
cd Smart-Resume-Screener
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate    # Windows
# source venv/bin/activate  # Linux/Mac

# Install dependencies
pip install -r requirements.txt

# Configure environment
copy .env.example .env    # Windows
# cp .env.example .env    # Linux/Mac

# Edit .env and add your Gemini API key:
# GEMINI_API_KEY=your_api_key_here

# Start the API server
uvicorn main:app --reload --port 8000
```

API docs available at: **http://localhost:8000/docs**

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

Frontend available at: **http://localhost:5173**

---

### ⚡ Single Command Startup (Frontend + Backend)

To launch both the FastAPI backend and Vite React frontend concurrently with a single command from the project root:

```bash
python start.py
```

*Or on Windows:*
```cmd
start.bat
```

*Or on Linux/macOS:*
```bash
./start.sh
```

---

## 🌐 Production Deployment Guide

### 1. Deploy Backend on Render (FastAPI)

1. Sign up / Log in to [Render](https://render.com).
2. Click **New +** → **Web Service** (or **Blueprint**).
3. Connect your GitHub repository: `bharath-ganga/Smart-Resume-Screener`.
4. Configure the Web Service settings:
   - **Name:** `smart-resume-screener-api`
   - **Root Directory:** `backend`
   - **Environment:** `Python 3`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Under **Environment Variables**, add:
   - `GEMINI_API_KEY`: `your_google_gemini_api_key`
   - `ALLOWED_ORIGINS`: `*` (or your Vercel frontend URL)
   - `PYTHON_VERSION`: `3.11.9`
6. Click **Deploy Web Service**.
7. Copy your backend service URL (e.g. `https://smart-resume-screener-api.onrender.com`).

---

### 2. Deploy Frontend on Vercel (React + Vite)

1. Sign up / Log in to [Vercel](https://vercel.com).
2. Click **Add New...** → **Project**.
3. Import your GitHub repository: `bharath-ganga/Smart-Resume-Screener`.
4. In the Project Configuration:
   - **Framework Preset:** `Vite`
   - **Root Directory:** Click Edit and select `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. Under **Environment Variables**, add:
   - `VITE_API_URL`: `https://your-render-backend-url.onrender.com` (from Step 1)
6. Click **Deploy**.
7. Your app is live at `https://your-project.vercel.app`!

---

## 📡 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/upload-resume` | Upload & parse a PDF/TXT resume |
| `GET`  | `/api/candidates` | List all parsed candidates |
| `GET`  | `/api/candidate/{id}` | Get single candidate |
| `DELETE` | `/api/candidate/{id}` | Delete candidate |
| `POST` | `/api/job-description` | Create job description |
| `GET`  | `/api/job-descriptions` | List all job descriptions |
| `DELETE` | `/api/job-description/{id}` | Delete job description |
| `POST` | `/api/screen` | Screen candidates against a job |
| `GET`  | `/api/screenings/{job_id}` | Get screening history |
| `GET`  | `/api/stats` | Dashboard statistics |

---

## 📁 Project Structure

```
Smart-Resume-Screener/
├── backend/                   # FastAPI Python backend
│   ├── main.py               # App entry point
│   ├── config.py             # Environment config
│   ├── database.py           # SQLite setup
│   ├── models.py             # Pydantic models
│   ├── requirements.txt      # Python dependencies
│   ├── services/
│   │   ├── parser.py         # PDF/TXT text extraction
│   │   └── gemini_service.py # Gemini AI integration
│   └── routers/
│       ├── resumes.py        # Resume upload endpoints
│       ├── jobs.py           # Job description endpoints
│       └── screening.py      # Scoring & shortlisting
│
├── frontend/                  # React + Vite frontend
│   └── src/
│       ├── api/index.ts      # Typed API service layer
│       ├── pages/
│       │   ├── Dashboard.tsx # Stats overview
│       │   ├── Screener.tsx  # Core screening workflow
│       │   ├── Candidates.tsx# Candidate database
│       │   └── Jobs.tsx      # Job descriptions
│       ├── components/
│       │   ├── Layout.tsx    # Sidebar navigation
│       │   ├── ResumeUploader.tsx
│       │   └── CandidateDetail.tsx
│       └── index.css         # Design system
│
├── App/                       # Original Streamlit app (preserved)
│   └── App.py
│
└── .env.example               # Environment variable template
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, TypeScript |
| Backend | Python, FastAPI |
| AI/LLM | Google Gemini 1.5 Flash |
| Database | SQLite (via aiosqlite) |
| PDF Parsing | pdfminer3 |
| Styling | Vanilla CSS (Solid Black & White AI Developer UI) |

---

## 👤 Author

**Bharath Ganga**
- **GitHub:** [@bharath-ganga](https://github.com/bharath-ganga)
- **Repository:** [Smart-Resume-Screener](https://github.com/bharath-ganga/Smart-Resume-Screener)
- **Email:** bharathganga7@gmail.com

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

