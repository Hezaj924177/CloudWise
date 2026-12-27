# CloudWise — Cloud Service Model & Cost Advisor

## 1. Project Overview

- **Project Name:** CloudWise
- **Student Name:** `[YOUR FULL NAME]`
- **University Roll Number:** `[YOUR ROLL NUMBER]`
- **Section:** `[CSE 1 / CSE 2 / CSE 3 / CSE AIML / CSE DS]`
- **Problem Chosen:** Problem 2 — CloudWise (Fundamental Cloud Computing · 25VA302)
- **Summary (≤ 15 words):** Recommends cloud models, compares simulated costs, and models hourly elastic scaling for startups.

---

## 2. System Parameters

All system parameters and ABES Cloud rate card values live in a **single configuration file**:  
**`src/config/cloudConfig.ts`**

| Parameter | Value | Description |
| --- | --- | --- |
| Target utilisation | `70%` (`0.7`) | Safe load threshold per running instance |
| Minimum instances | `1` | Minimum active instances at every hour |
| Scale-up delay | `1 hour` | Newly launched instances serve traffic from the next hour |
| Monthly billing period | `30 days` (`720 hours`) | Used across all monthly comparisons & Reserved IaaS |

**Formula:** `instancesNeeded(h) = max(1, ceil(rps(h) ÷ (instanceCapacity × 0.70)))`

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](./public/architecture-diagram.svg)

| Layer | Technology | Where It Runs | Service Model | Why Chosen |
| --- | --- | --- | --- | --- |
| **Frontend (UI)** | Next.js App Router, React, Tailwind CSS, Recharts | Vercel Hobby (Global Edge CDN) | **PaaS** | Zero server ops, automatic HTTPS, fast CDN delivery |
| **Backend (API)** | Next.js Route Handlers (Node.js + Zod) | Vercel Serverless Functions | **PaaS / FaaS** | Stateless, scales to zero when idle, auto-scales on traffic |
| **Database** | PostgreSQL + Prisma ORM | Neon Free Tier (1 GB) | **DBaaS (PaaS)** | Managed serverless Postgres, persists across redeploys |
| **Source Control & CI/CD** | Git + GitHub Public Repo | GitHub Free | **SaaS** | Version control, commit history, auto-deploy to Vercel |
| **Object Storage** | Not required (PDFs generated client-side via `jsPDF`) | Browser | — | Eliminates extra storage tier and credentials |
| **Optional AI Parser** | Hugging Face Inference API (with local heuristic fallback) | Hugging Face Free API | **SaaS / API** | Optional plain-English form autofill; app works without it |

The application is **100% stateless** — no important data is kept in server memory or local disk.

---

## 4. Proof of Zero Cost

| Service | Plan Used | Free Limits | Credit Card Required? |
| --- | --- | --- | --- |
| **Vercel** | Hobby (Free) | ~100 GB bandwidth, 100 GB-hrs serverless functions | **No** |
| **Neon PostgreSQL** | Free Tier | 1 GB storage, 100 compute-hrs, no expiry, scale-to-zero | **No** |
| **GitHub** | Free Public Repo | Unlimited public repositories & commits | **No** |
| **Hugging Face (Optional)** | Free Inference API | Free-tier token with rate limits (optional fallback built-in) | **No** |

**Confirmation:** I confirm that no credit/debit card was entered and no paid plan or pay-as-you-go trial was activated for any service used in this project.

---

## 5. Scaling to 800 Users

If all **800 students** open CloudWise simultaneously:

1. **Static pages & client charts** (`/`, `/workload`, `/cost-comparison`, `/simulator`) are served from **Vercel's global CDN** and computed client-side in the browser, handling thousands of concurrent views easily.
2. **What fails first:** **Database connections and cold starts.** On Neon Free Tier, a burst of 800 simultaneous `POST /api/scenarios` or `GET /api/dashboard` calls can exhaust direct Postgres connection limits or hit serverless cold-start latency (~1–3s if Neon scaled to zero).
3. **How elasticity handles it:**
   - Vercel automatically spins up multiple stateless serverless function instances in parallel.
   - Using Neon's **pooled connection string (`DATABASE_URL` with `-pooler`)** multiplexes hundreds of short-lived serverless requests over a small pool of backend DB connections.
   - Next optimizations for sustained high load: add read-through caching (e.g., `stale-while-revalidate` on `/api/dashboard`), rate-limiting on write endpoints, and keep Prisma singleton reuse enabled (`src/database/prisma.ts`).

---

## 6. Setup and API

### Local Installation

```bash
# 1. Clone repository
git clone https://github.com/[YOUR_USERNAME]/[YOUR_REPO].git
cd cloudwise

# 2. Install dependencies
npm install

# 3. Copy env template and fill in your Neon URLs & Roll Number
cp .env.example .env

# 4. Push Prisma schema to Neon PostgreSQL & seed sample scenarios
npx prisma db push
npm run db:seed

# 5. Run automated calculation tests
npm test

# 6. Start development server
npm run dev
```

### Environment Variables (`.env.example`)

Only variable **names** are committed in `.env.example` (no secrets):

- `DATABASE_URL` — Neon PostgreSQL pooled connection string
- `DIRECT_URL` — Neon PostgreSQL direct connection string (used by Prisma migrations)
- `ROLL_NO` — University roll number returned by `/health` and `/api/health`
- `COMMIT_SHA` — Optional commit SHA fallback (`VERCEL_GIT_COMMIT_SHA` is auto-set on Vercel)
- `HF_API_TOKEN` — Optional free Hugging Face token for AI workload parsing
- `HF_MODEL_ID` — Optional Hugging Face model ID (defaults to `mistralai/Mistral-7B-Instruct-v0.3`)

### REST API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Mandatory health check returning `{ roll_no, problem, commit }` |
| `GET` | `/api/health` | Mirror health check returning `{ roll_no, problem, commit }` |
| `POST` | `/api/estimate` | Accepts workload JSON, returns full cost breakdown, recommendation, elasticity & break-even JSON |
| `GET` | `/api/scenarios` | Lists recent saved scenarios from Neon PostgreSQL |
| `POST` | `/api/scenarios` | Saves workload + calculated results in Neon DB, returns shareable `/scenario/{id}` |
| `GET` | `/api/scenarios/[id]` | Fetches one saved scenario and fresh estimate JSON |
| `DELETE` | `/api/scenarios/[id]` | Deletes a saved scenario |
| `GET` | `/api/compare?a=ID1&b=ID2` | Returns side-by-side comparison & cost deltas of two saved scenarios |
| `GET` | `/api/dashboard` | Returns aggregated KPI metrics for `/dashboard` |
| `POST` | `/api/ai-parse` | Optional plain-English → workload JSON parser (Hugging Face + fallback) |

#### Example `POST /api/estimate` Request

```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Food Delivery Startup",
    "workloadType": "Food Delivery",
    "users": 320,
    "storageGb": 300,
    "dataOutGb": 650,
    "osControlRequired": false,
    "dataOnCampus": false,
    "trafficCurve": [30,18,12,8,8,14,28,55,75,90,120,260,420,350,140,95,110,165,290,480,460,280,140,65]
  }'
```

---

## 7. Important Links

- **Live Demo (Frontend):** `https://[YOUR-VERCEL-APP].vercel.app`
- **Health Endpoint:** `https://[YOUR-VERCEL-APP].vercel.app/health` (and `/api/health`)
- **Public GitHub Repository:** `https://github.com/[YOUR_USERNAME]/[YOUR_REPO]`
- **Demo Video (2–3 min, unlisted):** `[YOUR YOUTUBE / DRIVE LINK]`

---

## 8. Declaration

I declare that this project is my own individual work completed within the 48-hour hackathon window, and I can explain every file, formula, and architectural decision during the viva.

**AI Tools Used:** `[List AI tool(s) used and how — e.g. code scaffolding, debugging, documentation review. I have reviewed, tested, and understood all generated code.]`
