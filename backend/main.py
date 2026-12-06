from fastapi import FastAPI, Depends, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List, Literal
from datetime import datetime, timedelta
from jose import JWTError, jwt
from passlib.context import CryptContext
from pathlib import Path
import os
import re
import secrets
from dotenv import load_dotenv

from database import get_db, init_db, User, UserProfile, Startup, Founder, Outreach
from resume_parser import extract_text_from_pdf, extract_text_from_docx, parse_resume
from matching import compute_match_score
from email_generator import generate_email
from seed_data import STARTUPS
from additional_seed_data import EXTRA_STARTUPS

load_dotenv()

def _load_secret_key() -> str:
    configured_secret = os.getenv("SECRET_KEY")
    if configured_secret:
        return configured_secret

    secret_path = os.path.join(os.path.dirname(__file__), ".secret_key")
    try:
        with open(secret_path, "r", encoding="utf-8") as secret_file:
            secret = secret_file.read().strip()
    except FileNotFoundError:
        secret = secrets.token_urlsafe(32)
        try:
            with open(secret_path, "x", encoding="utf-8") as secret_file:
                secret_file.write(secret)
        except FileExistsError:
            with open(secret_path, "r", encoding="utf-8") as secret_file:
                secret = secret_file.read().strip()

    if not secret:
        raise RuntimeError("SECRET_KEY is empty; set SECRET_KEY or remove backend/.secret_key")
    return secret


SECRET_KEY = _load_secret_key()
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

app = FastAPI(title="ColdReach API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Startup event ──────────────────────────────────────────────────────────────
@app.on_event("startup")
def on_startup():
    init_db()
    _seed_database()


def _seed_database():
    db = next(get_db())
    try:
        for seed in STARTUPS + EXTRA_STARTUPS:
            startup = db.query(Startup).filter(Startup.name == seed["name"]).first()
            if not startup:
                startup = Startup(**{key: value for key, value in seed.items() if key != "founders"})
                db.add(startup)
                db.flush()
            for founder_data in seed["founders"]:
                existing = db.query(Founder).filter(
                    Founder.startup_id == startup.id,
                    Founder.name == founder_data["name"],
                ).first()
                if existing:
                    continue
                # Do not accept any contact addresses from the demo seed until they are verified.
                founder = Founder(
                    startup_id=startup.id,
                    **{
                        **founder_data,
                        "email": "",
                        "source_link": founder_data.get("source_link") or seed.get("source_link", ""),
                    },
                )
                db.add(founder)
        db.commit()
    finally:
        db.close()


# ── Auth helpers ───────────────────────────────────────────────────────────────
def verify_password(plain, hashed): return pwd_context.verify(plain, hashed)
def hash_password(password): return pwd_context.hash(password)

def create_token(data: dict):
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    return jwt.encode({**data, "exp": expire}, SECRET_KEY, algorithm=ALGORITHM)

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: int = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


# ── Schemas ────────────────────────────────────────────────────────────────────
class RegisterSchema(BaseModel):
    email: str
    name: str
    password: str

class ProfileUpdateSchema(BaseModel):
    education: Optional[List] = None
    skills: Optional[List[str]] = None
    experience: Optional[List] = None
    projects: Optional[List] = None
    interests: Optional[List[str]] = None
    preferred_roles: Optional[List[str]] = None
    summary: Optional[str] = None
    linkedin_url: Optional[str] = None
    github_url: Optional[str] = None

class OutreachUpdateSchema(BaseModel):
    status: Optional[Literal["recommended", "drafted", "sent", "responded", "interested", "rejected"]] = None
    email_subject: Optional[str] = None
    email_body: Optional[str] = None
    recipient_email: Optional[str] = None
    notes: Optional[str] = None

def validate_recipient_email(email: str) -> str:
    normalized_email = email.strip()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", normalized_email):
        raise HTTPException(422, "Enter a valid recipient email address")
    return normalized_email


# ── Auth routes ────────────────────────────────────────────────────────────────
@app.post("/api/auth/register")
def register(data: RegisterSchema, db: Session = Depends(get_db)):
    email = data.email.strip().lower()
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise HTTPException(422, "Enter a valid email address")
    if not data.name.strip() or len(data.name.strip()) > 120:
        raise HTTPException(422, "Name must be between 1 and 120 characters")
    if len(data.password) < 8 or len(data.password.encode("utf-8")) > 72:
        raise HTTPException(422, "Password must be at least 8 characters and no more than 72 bytes")
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(400, "Email already registered")
    user = User(email=email, name=data.name.strip(), hashed_password=hash_password(data.password))
    db.add(user)
    db.flush()
    profile = UserProfile(user_id=user.id)
    db.add(profile)
    db.commit()
    return {"access_token": create_token({"sub": str(user.id)}), "token_type": "bearer", "name": user.name}

@app.post("/api/auth/login")
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form.username).first()
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(401, "Invalid credentials")
    return {"access_token": create_token({"sub": str(user.id)}), "token_type": "bearer", "name": user.name}

@app.get("/api/auth/me")
def me(user: User = Depends(get_current_user)):
    return {"id": user.id, "email": user.email, "name": user.name}


# ── Profile routes ─────────────────────────────────────────────────────────────
@app.post("/api/profile/upload-resume")
async def upload_resume(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(413, "Resume must be 5 MB or smaller")
    filename = (file.filename or "").lower()
    if filename.endswith(".pdf"):
        text = extract_text_from_pdf(content)
    elif filename.endswith(".docx"):
        text = extract_text_from_docx(content)
    else:
        raise HTTPException(400, "Only PDF and DOCX supported")
    if not text.strip():
        raise HTTPException(400, "No readable text found in the resume")

    parsed = parse_resume(text)
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    if not profile:
        profile = UserProfile(user_id=user.id)
        db.add(profile)

    profile.skills = parsed["skills"]
    profile.education = parsed["education"]
    profile.experience = parsed["experience"]
    profile.projects = parsed["projects"]
    profile.summary = parsed["summary"]
    profile.resume_text = text[:5000]
    db.commit()
    return {"message": "Resume parsed", "parsed": parsed}

@app.get("/api/profile")
def get_profile(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    if not profile:
        return {}
    return {
        "name": user.name, "email": user.email,
        "education": profile.education, "skills": profile.skills,
        "experience": profile.experience, "projects": profile.projects,
        "interests": profile.interests, "preferred_roles": profile.preferred_roles,
        "summary": profile.summary, "linkedin_url": profile.linkedin_url,
        "github_url": profile.github_url,
    }

@app.put("/api/profile")
def update_profile(data: ProfileUpdateSchema, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    if not profile:
        profile = UserProfile(user_id=user.id)
        db.add(profile)
    for field, val in data.dict(exclude_none=True).items():
        setattr(profile, field, val)
    db.commit()
    return {"message": "Profile updated"}


# ── Founders / Matching ────────────────────────────────────────────────────────
@app.get("/api/founders")
def get_founders(db: Session = Depends(get_db)):
    founders = db.query(Founder).all()
    result = []
    for f in founders:
        s = f.startup
        result.append({
            "id": f.id, "name": f.name, "designation": f.designation,
            "email": None, "linkedin_url": f.linkedin_url,
            "source_link": f.source_link or s.source_link,
            "bio": f.bio, "skills": f.skills, "education": f.education,
            "startup": {
                "id": s.id, "name": s.name, "website": s.website,
                "industry": s.industry, "location": s.location,
                "founded_year": s.founded_year, "stage": s.stage,
                "description": s.description, "sector_tags": s.sector_tags,
            }
        })
    return result

@app.get("/api/founders/{founder_id}")
def get_founder(founder_id: int, db: Session = Depends(get_db)):
    f = db.query(Founder).filter(Founder.id == founder_id).first()
    if not f:
        raise HTTPException(404, "Founder not found")
    s = f.startup
    return {
        "id": f.id, "name": f.name, "designation": f.designation,
        "email": None, "linkedin_url": f.linkedin_url,
        "source_link": f.source_link or s.source_link,
        "bio": f.bio, "skills": f.skills, "education": f.education,
        "experience": f.experience,
        "startup": {
            "id": s.id, "name": s.name, "website": s.website,
            "industry": s.industry, "location": s.location,
            "founded_year": s.founded_year, "stage": s.stage,
            "description": s.description, "sector_tags": s.sector_tags,
            "source_link": s.source_link,
        }
    }

@app.get("/api/recommendations")
def get_recommendations(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    if not profile:
        raise HTTPException(400, "Complete your profile first")

    user_dict = {
        "name": user.name,
        "skills": profile.skills or [],
        "education": profile.education or [],
        "experience": profile.experience or [],
        "interests": profile.interests or [],
        "preferred_roles": profile.preferred_roles or [],
        "summary": profile.summary or "",
    }

    founders = db.query(Founder).all()
    results = []
    for f in founders:
        score, reasons = compute_match_score(user_dict, {
            "name": f.name, "bio": f.bio, "skills": f.skills or [],
            "education": f.education or [], "experience": f.experience or [],
        }, {
            "name": f.startup.name, "industry": f.startup.industry,
            "description": f.startup.description, "sector_tags": f.startup.sector_tags or [],
        })

        existing = db.query(Outreach).filter(
            Outreach.user_id == user.id, Outreach.founder_id == f.id
        ).first()

        results.append({
            "founder_id": f.id, "founder_name": f.name,
            "designation": f.designation, "linkedin_url": f.linkedin_url,
            "bio": f.bio, "skills": f.skills,
            "startup_name": f.startup.name, "startup_industry": f.startup.industry,
            "startup_location": f.startup.location, "startup_stage": f.startup.stage,
            "startup_website": f.startup.website, "startup_description": f.startup.description,
            "match_score": score, "match_reasons": reasons,
            "outreach_status": existing.status if existing else None,
            "outreach_id": existing.id if existing else None,
        })

    results.sort(key=lambda x: x["match_score"], reverse=True)
    return results


# ── Email generation ───────────────────────────────────────────────────────────
@app.post("/api/email/generate/{founder_id}")
def generate_founder_email(
    founder_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    founder = db.query(Founder).filter(Founder.id == founder_id).first()
    if not founder:
        raise HTTPException(404, "Founder not found")

    user_dict = {
        "name": user.name,
        "skills": profile.skills or [] if profile else [],
        "education": profile.education or [] if profile else [],
        "experience": profile.experience or [] if profile else [],
        "projects": profile.projects or [] if profile else [],
        "interests": profile.interests or [] if profile else [],
        "preferred_roles": profile.preferred_roles or [] if profile else [],
        "summary": profile.summary or "" if profile else "",
    }
    startup_dict = {
        "name": founder.startup.name, "industry": founder.startup.industry,
        "description": founder.startup.description, "sector_tags": founder.startup.sector_tags or [],
    }
    score, reasons = compute_match_score(user_dict, {
        "name": founder.name, "bio": founder.bio, "skills": founder.skills or [],
        "education": founder.education or [], "experience": founder.experience or [],
    }, startup_dict)

    email = generate_email(user_dict, {"name": founder.name}, startup_dict, reasons)

    # Upsert outreach
    outreach = db.query(Outreach).filter(
        Outreach.user_id == user.id, Outreach.founder_id == founder_id
    ).first()
    if not outreach:
        outreach = Outreach(user_id=user.id, founder_id=founder_id)
        db.add(outreach)
    outreach.match_score = score
    outreach.match_reasons = reasons
    outreach.email_subject = email["subject"]
    outreach.email_body = email["body"]
    if outreach.status == "recommended" or not outreach.status:
        outreach.status = "drafted"
    db.commit()
    db.refresh(outreach)

    return {
        "outreach_id": outreach.id, "subject": email["subject"],
        "body": email["body"], "match_score": score, "match_reasons": reasons,
    }


# ── Outreach routes ────────────────────────────────────────────────────────────
@app.get("/api/outreach")
def get_outreach(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter(UserProfile.user_id == user.id).first()
    user_dict = {
        "summary": profile.summary or "" if profile else "",
        "skills": profile.skills or [] if profile else [],
        "interests": profile.interests or [] if profile else [],
        "preferred_roles": profile.preferred_roles or [] if profile else [],
        "education": profile.education or [] if profile else [],
        "experience": profile.experience or [] if profile else [],
        "projects": profile.projects or [] if profile else [],
    }
    outreaches = db.query(Outreach).filter(Outreach.user_id == user.id).all()
    result = []
    for o in outreaches:
        f = o.founder
        score, reasons = compute_match_score(
            user_dict,
            {
                "name": f.name, "bio": f.bio, "skills": f.skills or [],
                "education": f.education or [], "experience": f.experience or [],
            },
            {
                "name": f.startup.name, "industry": f.startup.industry,
                "description": f.startup.description, "sector_tags": f.startup.sector_tags or [],
            },
        )
        result.append({
            "id": o.id, "status": o.status, "match_score": score,
            "match_reasons": reasons, "email_subject": o.email_subject,
            "email_body": o.email_body, "recipient_email": o.recipient_email,
            "notes": o.notes,
            "sent_at": o.sent_at.isoformat() if o.sent_at else None,
            "responded_at": o.responded_at.isoformat() if o.responded_at else None,
            "created_at": o.created_at.isoformat(),
            "founder": {
                "id": f.id, "name": f.name, "designation": f.designation,
                "linkedin_url": f.linkedin_url,
                "startup_name": f.startup.name, "startup_industry": f.startup.industry,
                "startup_location": f.startup.location,
            }
        })
    return result

@app.put("/api/outreach/{outreach_id}")
def update_outreach(
    outreach_id: int, data: OutreachUpdateSchema,
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    o = db.query(Outreach).filter(Outreach.id == outreach_id, Outreach.user_id == user.id).first()
    if not o:
        raise HTTPException(404, "Not found")
    if o.sent_at and (data.status == "drafted" or data.email_subject is not None or data.email_body is not None):
        raise HTTPException(409, "Sent emails cannot be reopened or edited")
    updates = data.dict(exclude_none=True)
    if "recipient_email" in updates:
        updates["recipient_email"] = validate_recipient_email(updates["recipient_email"])
    for field, val in updates.items():
        setattr(o, field, val)
    if data.status == "sent" and not o.sent_at:
        o.sent_at = datetime.utcnow()
    if data.status == "responded" and not o.responded_at:
        o.responded_at = datetime.utcnow()
    db.commit()
    return {"message": "Updated"}

# ── Stats ──────────────────────────────────────────────────────────────────────
@app.get("/api/stats")
def get_stats(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    outreaches = db.query(Outreach).filter(Outreach.user_id == user.id).all()
    stats = {"recommended": 0, "drafted": 0, "sent": 0, "responded": 0, "interested": 0, "rejected": 0}
    for o in outreaches:
        if o.status in stats:
            stats[o.status] += 1
    stats["total_founders"] = db.query(Founder).count()
    stats["total_startups"] = db.query(Startup).count()
    return stats


@app.get("/api/public/stats")
def get_public_stats(db: Session = Depends(get_db)):
    return {
        "total_startups": db.query(Startup).count(),
        "total_founders": db.query(Founder).count(),
    }


FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"


@app.get("/", include_in_schema=False)
@app.get("/{full_path:path}", include_in_schema=False)
def serve_frontend(full_path: str = ""):
    if full_path == "api" or full_path.startswith("api/"):
        raise HTTPException(404, "Not found")

    frontend_root = FRONTEND_DIST.resolve()
    requested_file = (frontend_root / full_path).resolve()
    if requested_file.is_relative_to(frontend_root) and requested_file.is_file():
        return FileResponse(requested_file)

    index_file = frontend_root / "index.html"
    if not index_file.is_file():
        raise HTTPException(404, "Frontend build not found")
    return FileResponse(index_file)
