import pymupdf
import docx
import re
from typing import Optional


def extract_text_from_pdf(file_bytes: bytes) -> str:
    doc = pymupdf.open(stream=file_bytes, filetype="pdf")
    return "\n".join(page.get_text() for page in doc)


def extract_text_from_docx(file_bytes: bytes) -> str:
    import io
    doc = docx.Document(io.BytesIO(file_bytes))
    return "\n".join(p.text for p in doc.paragraphs)


def parse_resume(text: str) -> dict:
    text_lower = text.lower()

    skills = _extract_skills(text_lower)
    education = _extract_education(text)
    experience = _extract_experience(text)
    projects = _extract_projects(text)
    summary = _extract_summary(text)

    return {
        "skills": skills,
        "education": education,
        "experience": experience,
        "projects": projects,
        "summary": summary,
        "raw_text": text
    }


SKILL_KEYWORDS = [
    "python", "javascript", "typescript", "java", "c++", "c#", "go", "rust", "kotlin", "swift",
    "react", "vue", "angular", "node.js", "django", "flask", "fastapi", "spring",
    "machine learning", "deep learning", "nlp", "computer vision", "data science",
    "tensorflow", "pytorch", "scikit-learn", "pandas", "numpy",
    "aws", "gcp", "azure", "docker", "kubernetes", "terraform", "ci/cd",
    "sql", "postgresql", "mysql", "mongodb", "redis", "elasticsearch",
    "product management", "product design", "ux", "ui", "figma",
    "finance", "accounting", "financial modeling", "excel", "tableau", "power bi",
    "marketing", "growth hacking", "seo", "content marketing", "social media",
    "sales", "business development", "crm", "fundraising",
    "operations", "supply chain", "logistics", "project management",
    "blockchain", "web3", "solidity", "defi",
    "android", "ios", "flutter", "react native",
    "devops", "linux", "git", "agile", "scrum"
]


def _extract_skills(text_lower: str) -> list:
    found = []
    for skill in SKILL_KEYWORDS:
        pattern = rf"(?<![a-z0-9]){re.escape(skill)}(?![a-z0-9])"
        if re.search(pattern, text_lower):
            found.append(skill)
    return found


def _extract_education(text: str) -> list:
    education = []
    patterns = [
        r"(B\.?Tech|B\.?E\.?|B\.?Sc|M\.?Tech|M\.?Sc|MBA|Ph\.?D|BCA|MCA|B\.?Com|M\.?Com|MBBS|B\.?A\.?|M\.?A\.?)\s*[,\-–]?\s*([A-Z][^\n,]{3,60}?)(?:\s*[,\-–]\s*(\d{4}))?",
        r"(IIT|IIM|NIT|BITS|AIIMS|ISB|Delhi University|Mumbai University|Pune University|Anna University)[^\n]{0,80}",
    ]
    for pat in patterns:
        for m in re.finditer(pat, text, re.IGNORECASE):
            entry = m.group(0).strip()
            if len(entry) > 5 and entry not in [e.get("raw", "") for e in education]:
                education.append({"raw": entry, "degree": m.group(1) if m.lastindex and m.lastindex >= 1 else "", "institution": ""})
    return education[:5]


def _extract_experience(text: str) -> list:
    experience = []
    lines = text.split("\n")
    exp_section = False
    for line in lines:
        line_lower = line.lower().strip()
        if any(h in line_lower for h in ["experience", "work history", "employment"]):
            exp_section = True
        elif any(h in line_lower for h in ["education", "skills", "projects", "certifications"]):
            exp_section = False
        if exp_section and len(line.strip()) > 10:
            year_match = re.search(r"\d{4}", line)
            if year_match or any(role in line_lower for role in ["engineer", "manager", "analyst", "developer", "intern", "lead", "director"]):
                experience.append({"raw": line.strip()})
    return experience[:8]


def _extract_projects(text: str) -> list:
    projects = []
    lines = text.split("\n")
    proj_section = False
    for line in lines:
        line_lower = line.lower().strip()
        if "project" in line_lower and len(line_lower) < 20:
            proj_section = True
        elif any(h in line_lower for h in ["experience", "education", "skills", "certifications", "awards"]):
            proj_section = False
        if proj_section and len(line.strip()) > 15:
            projects.append({"name": line.strip()})
    return projects[:6]


def _extract_summary(text: str) -> str:
    lines = text.split("\n")
    for i, line in enumerate(lines):
        if any(h in line.lower() for h in ["summary", "objective", "about", "profile"]):
            chunk = " ".join(lines[i+1:i+5])
            if len(chunk) > 30:
                return chunk[:500]
    return text[:300]
