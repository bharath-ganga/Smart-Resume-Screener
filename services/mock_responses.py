"""
services/mock_responses.py — Pre-baked mock LLM responses for demo/test mode.

Used when DEMO_MODE=1 or when OPENAI_API_KEY is not configured.
Responses simulate realistic LLM output so the full application
workflow can be demonstrated without a live API key.
"""
import random


# ── Mock parsed resume data ────────────────────────────────────────────────────

_MOCK_RESUMES = [
    {
        "name": "Alex Johnson",
        "email": "alex.johnson@email.com",
        "phone": "+1-555-0101",
        "skills": ["Python", "Machine Learning", "TensorFlow", "SQL", "Docker", "AWS", "FastAPI", "NumPy", "Pandas", "Git"],
        "education": [
            {"degree": "B.Sc. Computer Science", "institution": "MIT", "year": "2020", "gpa": "3.8"}
        ],
        "experience": [
            {
                "title": "Senior ML Engineer",
                "company": "DataTech Inc.",
                "duration": "2021 – Present",
                "description": "Built and deployed ML pipelines processing 10M+ records daily. Led a team of 4 engineers."
            },
            {
                "title": "Data Scientist",
                "company": "Analytics Corp",
                "duration": "2020 – 2021",
                "description": "Developed predictive models for customer churn with 89% accuracy."
            }
        ],
        "projects": [
            {
                "name": "Real-time Fraud Detection System",
                "description": "Designed a streaming ML system detecting fraudulent transactions with <100ms latency.",
                "technologies": ["Python", "Kafka", "TensorFlow", "Redis"]
            }
        ]
    },
    {
        "name": "Priya Sharma",
        "email": "priya.sharma@gmail.com",
        "phone": "+91-98765-43210",
        "skills": ["JavaScript", "React", "Node.js", "TypeScript", "MongoDB", "REST APIs", "CSS", "Git", "Jest"],
        "education": [
            {"degree": "B.Tech Information Technology", "institution": "IIT Bombay", "year": "2021", "gpa": "8.9/10"}
        ],
        "experience": [
            {
                "title": "Full Stack Developer",
                "company": "StartupXYZ",
                "duration": "2021 – Present",
                "description": "Built React-based dashboard serving 50K+ daily active users. Reduced load time by 40%."
            }
        ],
        "projects": [
            {
                "name": "E-commerce Platform",
                "description": "Developed a full-stack e-commerce app with real-time inventory and payment integration.",
                "technologies": ["React", "Node.js", "MongoDB", "Stripe"]
            },
            {
                "name": "Chat Application",
                "description": "Built a real-time chat app using WebSockets with 1000+ concurrent users.",
                "technologies": ["Socket.io", "React", "Express"]
            }
        ]
    },
    {
        "name": "Marcus Chen",
        "email": "marcus.chen@outlook.com",
        "phone": "+1-555-0203",
        "skills": ["Java", "Spring Boot", "Microservices", "Kubernetes", "PostgreSQL", "CI/CD", "AWS"],
        "education": [
            {"degree": "M.S. Software Engineering", "institution": "Carnegie Mellon University", "year": "2019", "gpa": "3.9"}
        ],
        "experience": [
            {
                "title": "Backend Engineer",
                "company": "FinServ Solutions",
                "duration": "2019 – Present",
                "description": "Architected microservices handling $50M+ in daily transactions. 99.99% uptime."
            }
        ],
        "projects": [
            {
                "name": "Payment Gateway Service",
                "description": "Designed fault-tolerant payment processing service using Spring Boot and Kafka.",
                "technologies": ["Java", "Spring Boot", "Kafka", "PostgreSQL"]
            }
        ]
    },
]

# ── Mock match results ─────────────────────────────────────────────────────────

_MOCK_MATCH_RESULTS = [
    {
        "skills_score": 85,
        "experience_score": 78,
        "projects_score": 82,
        "education_score": 90,
        "semantic_score": 80,
        "matched_skills": ["Python", "Machine Learning", "TensorFlow", "SQL", "Docker", "AWS"],
        "missing_skills": ["React", "TypeScript"],
        "strengths": [
            "Strong ML engineering background with production experience at scale",
            "Demonstrated ability to lead teams and deliver impactful projects",
            "Solid education from a top-tier institution"
        ],
        "weaknesses": [
            "Limited frontend/UI development experience",
            "No TypeScript mentioned in resume"
        ],
        "recommendation": "Shortlisted",
        "justification": "Alex demonstrates strong alignment with the core technical requirements. Their production ML experience at scale and team leadership are particularly relevant. Minor gaps in frontend technologies are acceptable for this role."
    },
    {
        "skills_score": 65,
        "experience_score": 58,
        "projects_score": 72,
        "education_score": 80,
        "semantic_score": 62,
        "matched_skills": ["JavaScript", "React", "Node.js", "REST APIs", "Git"],
        "missing_skills": ["Python", "Machine Learning", "SQL", "Docker"],
        "strengths": [
            "Strong frontend development skills with React",
            "Good project portfolio demonstrating real-world problem solving",
            "Experience with high-traffic production systems"
        ],
        "weaknesses": [
            "No Python or ML experience mentioned",
            "Limited backend/data engineering exposure",
            "Missing required cloud platform skills"
        ],
        "recommendation": "Review",
        "justification": "Priya shows strong web development skills and a good track record, but lacks the core ML and Python proficiency required for this role. Worth a conversation to assess adaptability and learning trajectory."
    },
    {
        "skills_score": 55,
        "experience_score": 70,
        "projects_score": 60,
        "education_score": 85,
        "semantic_score": 58,
        "matched_skills": ["SQL", "PostgreSQL", "AWS", "Kubernetes", "CI/CD"],
        "missing_skills": ["Python", "Machine Learning", "TensorFlow", "React", "TypeScript"],
        "strengths": [
            "Excellent system design and architecture skills",
            "Strong education background from CMU",
            "Solid DevOps and infrastructure experience"
        ],
        "weaknesses": [
            "Core ML/AI skills are absent",
            "Java-focused background may require significant reskilling",
            "No data science or analytics experience"
        ],
        "recommendation": "Not Recommended",
        "justification": "While Marcus has strong engineering fundamentals and impressive experience in backend systems, the role requires specific ML and Python expertise that are not present in his profile. The technical gap is too significant for this position."
    }
]

# ── Mock JD parse result ───────────────────────────────────────────────────────

MOCK_JD_RESULT = {
    "title": "Senior Machine Learning Engineer",
    "required_skills": ["Python", "Machine Learning", "TensorFlow", "SQL", "Docker", "AWS"],
    "preferred_skills": ["React", "TypeScript", "Kubernetes", "FastAPI"],
    "experience_requirements": "3+ years of production ML experience",
    "education_requirements": "Bachelor's or Master's in Computer Science, Statistics, or related field"
}


def get_mock_resume_parse(index: int = 0) -> dict:
    """Return a mock parsed resume."""
    return _MOCK_RESUMES[index % len(_MOCK_RESUMES)]


def get_mock_match_result(index: int = 0) -> dict:
    """Return a mock match result."""
    result = _MOCK_MATCH_RESULTS[index % len(_MOCK_MATCH_RESULTS)].copy()
    # Add slight randomness so multiple uploads look varied
    jitter = random.uniform(-3, 3)
    for key in ["skills_score", "experience_score", "projects_score", "education_score", "semantic_score"]:
        result[key] = max(0, min(100, result[key] + jitter))
    return result


def get_mock_jd_parse() -> dict:
    """Return a mock parsed job description."""
    return MOCK_JD_RESULT.copy()
