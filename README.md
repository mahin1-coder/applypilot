# ApplyPilot AI

AI-powered job application automation. Upload your resume once, and ApplyPilot tailors it for every job you target — generates cover letters, scores your fit, and keeps all your applications in one place.

Human-in-the-loop by design. Nothing gets submitted without you reviewing and clicking the button yourself.

---

## What it does

- **Resume parsing** — Upload a PDF, DOCX, or plain text resume. AI extracts your education, experience, projects, and skills into a structured profile.
- **Job search** — Search live jobs via the Adzuna API, import any job by URL, or paste the description directly.
- **Match scoring** — See a 0–100 match score per job with a full breakdown (skills, experience, education, location, work auth).
- **Resume tailoring** — AI rewrites your resume bullets to target each specific role, using only what's actually on your resume. Outputs Jake's Resume LaTeX format + ATS plain text.
- **Cover letters** — Specific, under-300-word cover letters. No filler phrases. References the real company and role.
- **Recruiter messages** — Short LinkedIn/email outreach drafts ready for your review before sending.
- **Application tracker** — Dashboard with status pipeline from Found → Applied → Interview → Offer.
- **Browser autofill** — Playwright script opens the application URL and pre-fills name, email, phone, LinkedIn, GitHub. You review and submit manually.

---

## Tech stack

- **Next.js 14** (App Router, TypeScript)
- **PostgreSQL + Prisma 5**
- **NextAuth v4** (credentials + JWT)
- **OpenAI gpt-4o**
- **Tailwind CSS v3** (dark theme)
- **BullMQ + Redis** (job queue, optional)
- **Playwright** (browser autofill, not headless)
- **Vitest** (unit tests)

---

## Local setup

### 1. Clone and install

```bash
git clone https://github.com/mahin1-coder/applypilot.git
cd applypilot
npm install
```

### 2. Environment

```bash
cp .env.example .env
```

Open `.env` and fill in:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `NEXTAUTH_SECRET` | Any random 32-char string (`openssl rand -base64 32`) |
| `NEXTAUTH_URL` | `http://localhost:3000` in dev |
| `OPENAI_API_KEY` | Your OpenAI API key |
| `ADZUNA_APP_ID` | Adzuna API app ID (free at developer.adzuna.com) |
| `ADZUNA_API_KEY` | Adzuna API key |

### 3. Database

```bash
# Run migrations
npx prisma migrate dev --name init

# Seed demo data
npx prisma db seed
```

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Demo login: `demo@applypilot.dev` / `demo1234`

---

## How to use it

1. **Sign up** at `/signup` or use the demo credentials
2. Go to **Profile** — upload your resume (PDF/DOCX) to auto-fill your profile
3. Review and save your profile
4. Go to **Jobs** — search via Adzuna, paste a URL, or paste the job description
5. Save a job to your list
6. Click into any saved job → **Score Match** to see your fit
7. Click **Tailor Resume** — AI rewrites your resume for that role
8. Click **Cover Letter** — AI writes a specific cover letter
9. Go to **Applications** → open the application → review everything in the tabs
10. When ready: click **Open Application**, fill the form manually (or use the autofill script), and mark it **Applied**
11. Generate a **Recruiter Message** draft, review it, then send it yourself and mark it sent

---

## Autofill script

The autofill script opens the job's application page in a real browser and fills common fields (name, email, phone, LinkedIn, GitHub) from your profile.

```bash
npx ts-node scripts/autofill.ts --applicationId <your-application-id>
```

Set `APPLYPILOT_SESSION_COOKIE` in your `.env` to your `next-auth.session-token` cookie value so the script can fetch your profile from the API.

The browser stays open. You review and submit the form yourself. The script never clicks the submit button.

---

## PDF compilation

Tailored resumes are generated as LaTeX source using Jake's Resume template. If `pdflatex` is installed on your system, PDF files are compiled automatically. Otherwise, you get the `.tex` source and ATS plain text fallback — both are always available.

To install pdflatex on macOS:

```bash
brew install --cask mactex-no-gui
```

---

## Tests

```bash
npm test
```

Tests cover resume text extraction, AI parsing, and match scoring.

---

## Deployment

The app is a standard Next.js app. Deploy to Vercel, Railway, or any platform that supports Node.js.

Required in production:
- A PostgreSQL database
- Redis (for BullMQ, optional but recommended for background jobs)
- `STORAGE_TYPE=s3` with S3 credentials if you want file uploads stored in S3

---

## What it won't do

- Submit applications on your behalf
- Bypass CAPTCHAs
- Fabricate resume content or credentials
- Auto-send recruiter messages
- Log into job portals without your active involvement

All AI output is presented for your review before anything goes anywhere.

---

## License

MIT
