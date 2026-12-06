from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def calibrate_match_score(raw_score: float, has_profile: bool) -> float:
    if not has_profile:
        return 0.0
    bounded_score = max(0.0, min(float(raw_score), 100.0))
    if bounded_score <= 5:
        return round(bounded_score * 16, 1)
    return round(80 + (bounded_score - 5) * (20 / 95), 1)


def build_user_text(profile: dict) -> str:
    parts = []
    if profile.get("summary"):
        parts.append(profile["summary"])
    if profile.get("skills"):
        parts.append("Skills: " + ", ".join(profile["skills"]))
    if profile.get("interests"):
        parts.append("Interests: " + ", ".join(profile["interests"]))
    if profile.get("preferred_roles"):
        parts.append("Preferred roles: " + ", ".join(profile["preferred_roles"]))
    for edu in (profile.get("education") or []):
        raw = edu.get("raw") or edu.get("institution") or ""
        if raw:
            parts.append(raw)
    for exp in (profile.get("experience") or [])[:3]:
        raw = exp.get("raw") or exp.get("company") or ""
        if raw:
            parts.append(raw)
    return " | ".join(parts)


def build_founder_text(founder: dict, startup: dict) -> str:
    parts = [
        founder.get("bio", ""),
        f"Startup: {startup.get('name', '')} - {startup.get('description', '')}",
        f"Industry: {startup.get('industry', '')}",
        "Skills: " + ", ".join(founder.get("skills") or []),
        "Tags: " + ", ".join(startup.get("sector_tags") or []),
    ]
    for edu in (founder.get("education") or []):
        raw = edu.get("raw") or edu.get("institution") or edu.get("degree") or ""
        if raw:
            parts.append(raw)
    return " | ".join(filter(None, parts))


def compute_match_score(user_profile: dict, founder: dict, startup: dict) -> tuple[float, list]:
    reasons = []
    score = 0.0

    # Local TF-IDF keeps matching private and usable without a hosted model or API key.
    user_text = build_user_text(user_profile)
    founder_text = build_founder_text(founder, startup)

    vectorizer = TfidfVectorizer(
        stop_words="english", ngram_range=(1, 2), sublinear_tf=True
    )
    if vectorizer.build_analyzer()(user_text) and vectorizer.build_analyzer()(founder_text):
        vectors = vectorizer.fit_transform([user_text, founder_text])
        semantic_score = float(cosine_similarity(vectors[0], vectors[1])[0][0])
        score += semantic_score * 60
    else:
        semantic_score = 0.0

    # Skill overlap (25% weight)
    user_skills = {s.strip().lower() for s in (user_profile.get("skills") or []) if s.strip()}
    founder_skills = {s.strip().lower() for s in (founder.get("skills") or []) if s.strip()}
    startup_tags = {t.strip().lower() for t in (startup.get("sector_tags") or []) if t.strip()}
    all_founder_tags = founder_skills | startup_tags

    if user_skills and all_founder_tags:
        overlap = user_skills & all_founder_tags
        skill_score = min(len(overlap) / max(len(user_skills), 1), 1.0)
        score += skill_score * 25
        if overlap:
            reasons.append(f"Shared skills/interests: {', '.join(sorted(overlap)[:4])}")

    # Interest alignment (15% weight)
    user_interests = {i.strip().lower() for i in (user_profile.get("interests") or []) if i.strip()}
    user_roles = {r.strip().lower() for r in (user_profile.get("preferred_roles") or []) if r.strip()}
    all_user_prefs = user_interests | user_roles

    startup_context = startup_tags | {startup.get("industry", "").strip().lower()}
    if all_user_prefs and startup_context:
        interest_overlap = all_user_prefs & startup_context
        interest_score = min(len(interest_overlap) / max(len(all_user_prefs), 1), 1.0)
        score += interest_score * 15
        if interest_overlap:
            reasons.append(f"Aligned with your interests: {', '.join(sorted(interest_overlap)[:3])}")

    # Education bonus
    user_edu_text = " ".join(
        (e.get("raw") or e.get("institution") or "").lower()
        for e in (user_profile.get("education") or [])
    )
    founder_edu_text = " ".join(
        (e.get("institution") or e.get("raw") or "").lower()
        for e in (founder.get("education") or [])
    )
    elite = ["iit", "iim", "bits", "nit", "aiims", "isb", "stanford", "mit", "harvard"]
    user_elite = [e for e in elite if e in user_edu_text]
    founder_elite = [e for e in elite if e in founder_edu_text]
    if user_elite and founder_elite:
        common_elite = set(user_elite) & set(founder_elite)
        if common_elite:
            score = min(score + 5, 100)
            reasons.append(f"Shared elite institution background ({', '.join(common_elite).upper()})")

    if semantic_score > 0.4:
        reasons.append(f"Strong profile alignment with {startup.get('name', 'this startup')}'s domain")

    if not reasons:
        reasons.append(f"Relevant opportunity in {startup.get('industry', 'tech')} sector")

    has_profile = any(
        user_profile.get(field)
        for field in ("summary", "skills", "interests", "preferred_roles", "education", "experience", "projects")
    )
    return calibrate_match_score(score, has_profile), reasons
