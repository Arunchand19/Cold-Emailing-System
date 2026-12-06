# Cold-Emailing Methodology

## 1. Approach

ColdReach helps a candidate move from a resume to a thoughtful, reviewable introduction to an Indian startup. The product flow is: create an account, upload and review extracted profile details, select interests and roles, inspect ranked founders and reasons, draft/edit/copy an email, and manually track status and follow-ups.

The public Mapped landing page presents a similar high-level journey (background → ranked people → reviewable email). ColdReach adapts that pattern for Indian startup founders and early-career opportunities. The research here used the public landing page only; no Mapped account was created and no private product screens or user data were accessed.

Development focused on a local-first prototype with user-controlled, one-at-a-time email composition. Founder addresses are not seeded: the sender must enter a public business address they verified, review the final draft, and continue to Gmail. ColdReach opens a prefilled compose window but never sends automatically; the user marks outreach sent only after sending in Gmail.

## 2. Data Sourcing

The included demo database contains **72 startup records and 100 founder records**. It is a static prototype, not a verified or continuously maintained directory. The original 20 startups and 29 founder records are in `backend/seed_data.py`. The 52 additional companies and 71 founder records in `backend/additional_seed_data.py` were identified from Wikidata's public company-country, founder, industry, official-website, and inception-date statements. Each added startup and founder points to the corresponding Wikidata company item; the official company site is stored separately. Wikidata is community-edited and the additional names/roles have not been independently cross-checked against current company pages. A source pointer is traceability, not proof that each role, description, stage, or location is current. Re-verify the records before outreach.

Selection favors recognisable Indian-founded or India-operating startups across fintech, commerce, SaaS, education, health, logistics, and climate-related areas. Dataset size is intentionally small to keep quality review feasible. No founder email addresses are claimed as verified or published in this prototype.

For a production data pipeline, maintain a per-field source URL and checked-at timestamp, record corrections, honor each source's terms and robots/access restrictions, and offer a process to remove or update personal data.

## 3. Email-Finding Method

No personal founder email was retained in the seed data: the source file originally contained unverified address guesses, so those values were removed rather than presented as fact.

For responsible future research:

1. Prefer a contact address explicitly published on the startup's official contact, press, careers, or leadership page.
2. Check public professional profiles and directories only where their terms permit the intended use; preserve the exact source URL and date.
3. Do not infer a person's address from a company-domain pattern. A DNS MX lookup only indicates that a domain has mail-routing records; it does not verify a specific mailbox.
4. Use a reputable verification service only if its terms allow the workflow, and treat its result as probabilistic. Do not use SMTP probing or send unsolicited verification messages.
5. In this application, the sender manually enters the recipient and confirms each send. The API does not discover, infer, or prefill founder email addresses.

**Cost per 1,000 founder contacts:** a cautious manual workflow using public pages and free DNS/MX lookups has $0 direct tool cost, excluding researcher time. If a paid discovery or mailbox-verification provider is later selected, budget approximately **$10–$50 per 1,000 addresses for verification alone** as an illustrative planning range (1–5 cents per check). Discovery, enrichment, mailbox/domain subscriptions, taxes, and human review may add cost. This is not a vendor quote; prices and coverage change, and every provider must be checked before procurement.

## 4. Matching and Personalisation

Matching runs locally with scikit-learn TF-IDF on candidate background text and founder/startup descriptions, then combines:

- text similarity (up to 60 points),
- exact skill overlap with founder skills and startup tags (up to 25 points),
- exact interest/role alignment with startup industry and tags (up to 15 points),
- a small shared-institution bonus (up to 5 points, capped at 100).

For display, non-empty profiles use a deliberately liberal score scale: raw scores from 0–5 map linearly to 0–80, and scores from 5–100 map linearly to 80–100. Thus a raw score of 5 displays as 80; a profile with no matching data remains 0. Good matches score 70–100, medium matches 50–69, and low matches below 50. The API sorts recommendations by score and returns concise reasons such as shared skills or aligned interests. These are transparent heuristics, not calibrated probabilities or employment outcomes. Exact-match rules can miss synonyms.

Email drafts use only facts present in the candidate profile and the seeded company description. Regeneration includes every available education, experience, project, and skill entry, along with profile summary and career interests; the opening is tailored to the startup's recorded industry and description. Missing details are omitted rather than invented. The user can edit or regenerate the draft; the final review remains with the user.

## 5. Tools and AI Used

- React, Vite, Tailwind CSS, Framer Motion, Recharts, and Lucide icons for the web client.
- FastAPI, SQLAlchemy, SQLite, and JSON Web Tokens for the API and local persistence.
- PyMuPDF and python-docx for PDF/DOCX text extraction.
- scikit-learn TF-IDF/cosine similarity for local text matching; there is no hosted model call or paid API key.
- No proprietary email-finding dataset or automated web scraper is included.

## 6. Tech Stack and Architecture

The single-page React client calls a FastAPI REST API through Vite's `/api` development proxy. FastAPI authenticates users with bearer JWTs, stores profiles/startups/founders/outreach in SQLAlchemy, and defaults to SQLite. Resume uploads are parsed in memory; extracted structured fields are saved to the user's profile. Recommendations are calculated from the profile and seed database at request time. Drafts and status changes are stored per user and founder.

The authenticated application saves each reviewed email and manually entered recipient, then creates a Gmail compose URL with the recipient, subject, and body. Actual sending remains in Gmail and requires the user to click Send there. The application does not access Gmail credentials, send mail, or provide bulk sending. Users can mark a message sent only after returning from Gmail and confirming the action. Production should use a managed database, upload scanning/retention controls, rate limits, and observability.

## 7. Costs

- **Prototype development/API cost:** $0 in paid API or model charges; it uses local/open-source code and runs on the developer's machine. Developer time and existing hardware are excluded; personal hours were not recorded by the project.
- **Local database and matching:** $0 incremental service cost.
- **Email discovery/verification:** $0 direct cost for manual research and DNS/MX checks, excluding labor. A third-party verifier might add roughly $10–$50 per 1,000 checks under the planning assumption above.
- **Hosting:** local use is free. Small public deployments may fit provider free tiers, but quotas and availability change; for planning, allow $0–$25/month for a modest demo and more for persistent production hosting, outbound email, backups, and monitoring. This is an estimate, not a current provider quote.

## 8. Limitations and Trade-offs

- The dataset is small and not audited field-by-field; company stages, descriptions, biographies, and URLs may be stale.
- TF-IDF uses lexical overlap rather than deep semantic understanding, and the score is not calibrated.
- Resume extraction is heuristic; PDFs with columns, images, or unusual formatting can parse poorly.
- There is no email inbox sync, open tracking, bounce handling, or automatic follow-up.
- Each recipient is entered manually and attested by the user; the application does not verify the address against its source or mailbox. Gmail may require the user to sign in, and compose URLs can be subject to browser/provider limitations.
- SQLite is suitable for local demonstration, not concurrent production traffic. Authentication and upload limits need production hardening.
- The public methodology source cannot verify every detail in the existing seed data; provenance review remains a pre-launch task.

## 9. Beyond the Product (Brownie Points)

- Build a source-backed, consent-aware dataset with provenance, update timestamps, correction/removal workflows, and confidence labels.
- Add role and location filters, founder/company search, duplicate detection, and explainable match-factor breakdowns.
- Evaluate match quality with opt-in user feedback and a labelled test set; monitor score calibration and fairness.
- Offer candidate-controlled profile sharing and encrypted resume storage with deletion/retention settings.
- Integrate calendar scheduling and a user's own mailbox only after explicit authorization, with strict recipient allowlists and safeguards against bulk outreach.
- Add a privacy-preserving follow-up planner, reminders, and outcome analytics that distinguish drafts, test sends, actual sends, replies, and user-labelled outcomes.
- Deploy with managed PostgreSQL, secure secret storage, audit logs, abuse/rate controls, backups, and documented data-provider terms.
