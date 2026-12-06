# Cold-Emailing System

<img width="1917" height="912" alt="Screenshot 2026-12-06 114044" src="https://github.com/user-attachments/assets/2ec082d6-8b56-407a-a97c-b68f57ba8ce6" />
<img width="1917" height="911" alt="Screenshot 2026-12-06 114104" src="https://github.com/user-attachments/assets/c7b2ffb8-cbd8-4568-ab27-17132b2cc157" />
<img width="1917" height="902" alt="Screenshot 2026-12-06 114237" src="https://github.com/user-attachments/assets/279a4e01-5649-4e0e-8775-e8f6ec7e529f" />
<img width="1917" height="908" alt="Screenshot 2026-12-06 114357" src="https://github.com/user-attachments/assets/638745e5-4b3c-4acd-a2c5-293e0c80c3ad" />



Cold-Emailing is a local-first prototype for students and early-career candidates to discover Indian startup founders, understand why a startup may fit their background, draft personalized outreach, and track follow-ups.

The app supports **one-at-a-time, user-confirmed Gmail compose**. Founder addresses are never guessed or prefilled: the user enters a public business contact they personally verified. ColdReach opens a Gmail compose window with the recipient, subject, and message filled in; it does not send email automatically. After sending in Gmail, the user can mark the outreach as sent.

## What works

- Email/password registration and login with bearer-token authentication.
- PDF/DOCX resume upload and basic extraction of skills, education, work history, projects, and summary.
- Editable profile fields, interests, and preferred roles.
- Ranked recommendations for **72 Indian startups and 100 founder profiles** in the included demo dataset.
- Local TF-IDF similarity plus skill, interest, and education signals; scores are shown from 0–100 with Good (70–100), Medium (50–69), and Low (<50) match bands.
- Founder and startup profile pages with website and source links.
- Personalized email drafting, editing, regenerating, copying, and saving.
- Prefilled Gmail compose, manually confirmed sent status, outreach tracking, dashboard charts, and follow-up reminders.
- Responsive interface with animated transitions and charts.

## Run locally (Windows)

### Backend

Python 3.10+ is recommended. From PowerShell:

```powershell
cd .\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn main:app --reload
```

The API is available at `http://localhost:8000`; interactive API docs are at `http://localhost:8000/docs`. SQLite creates `coldmail.db` in the backend working directory on first run.

Create `backend\.env` to set a stable local signing key:

```dotenv
SECRET_KEY=replace-with-a-long-random-secret
```

Click **Open draft in Gmail** to save the reviewed subject/body and open Gmail with the manually entered recipient. The user must review and click Send in Gmail. Return to ColdReach and choose **I sent it — mark as sent / closed** only after sending. Reopening a sent/closed email is an explicit action and does not send it automatically. Respect company contact preferences, applicable anti-spam laws, and opt-out requests.

### Frontend

In another PowerShell terminal:

```powershell
cd .\frontend
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). Vite proxies `/api` requests to `http://localhost:8000`.

### Deploy to Render

The root `render.yaml` configures one Render web service to install the backend and frontend dependencies, build the Vite app, and serve the frontend and API from the same origin. The root `.python-version` pins Python to 3.11.11 for compatibility with the pinned scientific Python packages.

1. Push this repository to GitHub.
2. In Render, choose **New → Blueprint**, connect this repository, and apply the `render.yaml` configuration.
3. After the deploy succeeds, open the service's `onrender.com` URL. The frontend and `/api` endpoints are served from that URL.

The Blueprint uses Render's free web-service plan and SQLite. Free instances have an ephemeral filesystem, so accounts, profiles, and outreach data can be lost when the service restarts or redeploys. For durable production data, configure a persistent database and set `DATABASE_URL`; keep `SECRET_KEY` stable. Render generates `SECRET_KEY` for this Blueprint.

### Checks

```powershell
cd .\frontend
npm run build
npm run lint
cd ..\backend
python -m unittest test_matching
```
The application is running:

Frontend: http://localhost:5173
Backend/API docs: http://localhost:8000/docs

## Data notes

The demo data is a static seed set (72 startups, 100 founder records), not a live or commercially licensed database. The original 20-startup seed is in `backend/seed_data.py`; 52 additional company/founder records are based on Wikidata's public country, founder, industry, website, and founding-date statements in `backend/additional_seed_data.py`. Each additional record links to its Wikidata company item and official website. Wikidata is community-edited, and these records have not been independently checked against each company's current leadership pages. Verify identities, roles, and websites before outreach. Founder contact emails are blank by design.

For responsible enrichment, use company websites, public company directories whose terms permit the use, and publicly posted professional profiles. Record a source URL and retrieval date for each fact. Do not scrape restricted services, infer personal email addresses from naming patterns, or treat an MX record as proof that a specific mailbox exists. Prefer a company-published contact address or an opt-in contact. Verify any address using the provider's permitted verification workflow before use.

See [METHODOLOGY.md](./METHODOLOGY.md) for the sourcing, matching, cost assumptions, architecture, trade-offs, and future-work notes. It is a local document ready to copy into Google Docs; no Google Docs account was available to create or publish a public document link from this workspace.

## Known limitations

- Resume parsing uses keyword/section heuristics and must be reviewed by the user.
- TF-IDF is lexical similarity, not a pretrained semantic model; match scores are heuristic, not hiring probabilities.
- Seeded startup/founder details can become stale and are not an endorsement of contacting a person.
- Responses and interest are manually tracked; there is no mailbox sync, CRM integration, or automated follow-up.
- Production deployment needs a persistent database, a stable secret, HTTPS, rate limits, privacy/retention controls, and a reviewed data provenance process.
