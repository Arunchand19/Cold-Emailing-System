def _clean(value):
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        value = str(value)
    if not isinstance(value, str):
        return ""
    return " ".join(value.split()).strip()


def _entry_text(entry):
    if isinstance(entry, str):
        return _clean(entry)
    if not isinstance(entry, dict):
        return ""

    raw = _clean(entry.get("raw"))
    if raw:
        return raw

    role = _clean(entry.get("role"))
    company = _clean(entry.get("company"))
    years = _clean(entry.get("years") or entry.get("year"))
    if role and company:
        text = f"{role} at {company}"
        return f"{text} ({years})" if years else text

    degree = _clean(entry.get("degree"))
    institution = _clean(entry.get("institution"))
    if degree and institution:
        text = f"{degree} at {institution}"
        return f"{text} ({years})" if years else text

    name = _clean(entry.get("name") or entry.get("title"))
    description = _clean(entry.get("description") or entry.get("details"))
    if name and description:
        return f"{name}: {description}"
    if name:
        return name

    return " — ".join(
        _clean(entry.get(key))
        for key in ("degree", "institution", "company", "role", "years", "year", "description")
        if _clean(entry.get(key))
    )


def _entries(value):
    if not isinstance(value, (list, tuple)):
        value = [value] if value else []
    return [text for text in (_entry_text(item) for item in value) if text]


def _unique(values):
    result = []
    seen = set()
    for value in values:
        key = value.casefold()
        if key not in seen:
            result.append(value)
            seen.add(key)
    return result


def generate_email(user, founder, startup, match_reasons):
    user_name = _clean(user.get("name")) or "there"
    founder_full_name = _clean(founder.get("name"))
    founder_name = founder_full_name.split()[0] if founder_full_name else "there"
    startup_name = _clean(startup.get("name")) or "your company"
    industry = _clean(startup.get("industry"))
    description = _clean(startup.get("description"))

    preferred_roles = _unique(_entries(user.get("preferred_roles")))
    skills = _unique(_entries(user.get("skills")))
    education = _unique(_entries(user.get("education")))
    experience = _unique(_entries(user.get("experience")))
    projects = _unique(_entries(user.get("projects")))
    interests = _unique(_entries(user.get("interests")))
    summary = _clean(user.get("summary"))

    role = preferred_roles[0] if preferred_roles else ""
    if role:
        subject = f"Exploring {role} opportunities at {startup_name}"
        opportunity = f"explore potential {role} opportunities"
    elif industry:
        subject = f"Exploring opportunities at {startup_name}"
        opportunity = f"explore potential opportunities in {industry}"
    else:
        subject = f"Exploring opportunities at {startup_name}"
        opportunity = "explore potential opportunities with your team"

    paragraphs = [
        f"Hi {founder_name},",
        f"I'm {user_name}, and I'm reaching out to {opportunity} at {startup_name}.",
    ]
    if industry and description:
        paragraphs.append(f"I'm particularly interested in your work in {industry}: {description}")
    elif industry:
        paragraphs.append(f"I'm particularly interested in the work {startup_name} is doing in {industry}.")
    elif description:
        paragraphs.append(f"I'm particularly interested in {startup_name}'s work: {description}")

    for reason in match_reasons or []:
        reason = _clean(reason)
        if reason.startswith("Shared skills/interests:"):
            overlap = _clean(reason.split(":", 1)[1])
            if overlap:
                paragraphs.append(f"I noticed a potential overlap around {overlap}, which is part of why I'm reaching out.")
                break
        if reason.startswith("Aligned with your interests:"):
            overlap = _clean(reason.split(":", 1)[1])
            if overlap:
                paragraphs.append(f"I'm also interested in {overlap}, which connects naturally with your company's focus.")
                break

    background = []
    if summary:
        background.append(f"Professional summary: {summary}")
    if education:
        background.append("Education:\n" + "\n".join(f"- {entry}" for entry in education))
    if experience:
        background.append("Experience:\n" + "\n".join(f"- {entry}" for entry in experience))
    if projects:
        background.append("Projects:\n" + "\n".join(f"- {entry}" for entry in projects))
    if skills:
        background.append("Skills: " + ", ".join(skills))
    if interests:
        background.append("Areas of interest: " + ", ".join(interests))
    if preferred_roles:
        background.append("Preferred roles: " + ", ".join(preferred_roles))

    if background:
        paragraphs.append("A little about my background:\n" + "\n\n".join(background))

    paragraphs.extend([
        f"If you think my background could be relevant to {startup_name}, would you be open to a brief conversation? "
        "I'd be glad to share more and learn about your team's priorities. If there isn't a suitable opportunity "
        "right now, I completely understand.",
        "Thank you for your time,",
        user_name,
    ])
    return {"subject": subject, "body": "\n\n".join(paragraphs)}
