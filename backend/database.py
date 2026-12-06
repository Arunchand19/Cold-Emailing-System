from sqlalchemy import create_engine, Column, Integer, String, Float, Text, DateTime, Boolean, ForeignKey, JSON, inspect, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./coldmail.db")
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    name = Column(String)
    hashed_password = Column(String)
    created_at = Column(DateTime, default=datetime.utcnow)
    profile = relationship("UserProfile", back_populates="user", uselist=False)
    outreaches = relationship("Outreach", back_populates="user")


class UserProfile(Base):
    __tablename__ = "user_profiles"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), unique=True)
    education = Column(JSON, default=[])
    skills = Column(JSON, default=[])
    experience = Column(JSON, default=[])
    projects = Column(JSON, default=[])
    interests = Column(JSON, default=[])
    preferred_roles = Column(JSON, default=[])
    summary = Column(Text, default="")
    linkedin_url = Column(String, default="")
    github_url = Column(String, default="")
    resume_text = Column(Text, default="")
    embedding = Column(Text, default="")  # JSON serialized vector
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    user = relationship("User", back_populates="profile")


class Startup(Base):
    __tablename__ = "startups"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    website = Column(String)
    industry = Column(String)
    sector_tags = Column(JSON, default=[])
    location = Column(String)
    founded_year = Column(Integer)
    stage = Column(String)
    description = Column(Text)
    source_link = Column(String)
    founders = relationship("Founder", back_populates="startup")


class Founder(Base):
    __tablename__ = "founders"
    id = Column(Integer, primary_key=True, index=True)
    startup_id = Column(Integer, ForeignKey("startups.id"))
    name = Column(String, index=True)
    designation = Column(String)
    email = Column(String)
    linkedin_url = Column(String)
    source_link = Column(String, default="")
    education = Column(JSON, default=[])
    experience = Column(JSON, default=[])
    skills = Column(JSON, default=[])
    bio = Column(Text, default="")
    embedding = Column(Text, default="")
    startup = relationship("Startup", back_populates="founders")
    outreaches = relationship("Outreach", back_populates="founder")


class Outreach(Base):
    __tablename__ = "outreaches"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    founder_id = Column(Integer, ForeignKey("founders.id"))
    match_score = Column(Float, default=0.0)
    match_reasons = Column(JSON, default=[])
    email_subject = Column(String, default="")
    email_body = Column(Text, default="")
    recipient_email = Column(String, default="")
    status = Column(String, default="recommended")  # recommended|drafted|sent|responded|interested|rejected
    sent_at = Column(DateTime, nullable=True)
    responded_at = Column(DateTime, nullable=True)
    notes = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    user = relationship("User", back_populates="outreaches")
    founder = relationship("Founder", back_populates="outreaches")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    Base.metadata.create_all(bind=engine)
    founder_columns = {column["name"] for column in inspect(engine).get_columns("founders")}
    if "source_link" not in founder_columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE founders ADD COLUMN source_link VARCHAR NOT NULL DEFAULT ''"))
    outreach_columns = {column["name"] for column in inspect(engine).get_columns("outreaches")}
    if "recipient_email" not in outreach_columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE outreaches ADD COLUMN recipient_email VARCHAR NOT NULL DEFAULT ''"))
