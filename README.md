# CloudWise

## 1. Project Overview

- **Project name:** CloudWise
- **Student name:** Anant Chaturvedi
- **Roll number:** `2500320100182`
- **Section:** CSE 1
- **Course:** Fundamental Cloud Computing (`25VA302`)
- **Problem chosen:** Problem 2 — CloudWise (Service-model and cost advisor)
- **Summary (12 words):** Recommends cloud service/deployment models, compares ABES Cloud costs, and simulates 24-hour elasticity.

---

## 2. System Parameters

Every student builds with the Page 1 system parameters, centralized in **one file**: [`src/config/cloudConfig.ts`](src/config/cloudConfig.ts).

| Parameter | Value | Config Key |
|---|---|---|
| Target utilisation | `70%` per instance | `SYSTEM_PARAMETERS.targetUtilisation` (`0.7`) |
| Minimum instances | `1`, at every hour | `SYSTEM_PARAMETERS.minInstances` (`1`) |
| Scale-up delay | `1` hour | `SYSTEM_PARAMETERS.scaleUpDelayHours` (`1`) |
| Billing month | `30` days (`720` hours) | `SYSTEM_PARAMETERS.hoursPerMonth` (`720`) |

**Instance formula:**

```text
instances_needed(h) = max(1, ceiling(requests_per_second(h) ÷ (instance_capacity × 0.70)))
```

All fictional **ABES Cloud rate card** prices (IaaS Small/Medium/Large, Reserved IaaS 40% off, PaaS ₹6/hr, SaaS ₹150/user/mo, On-Premise ₹2,40,000 over 36 mo + ₹3,000/mo, Storage ₹2/GB-mo, Data transfer out ₹5/GB) also live in [`src/config/cloudConfig.ts`](src/config/cloudConfig.ts).

---

## 3. Technical Architecture

![CloudWise Architecture Diagram](docs/architecture.svg)

| Layer | Technology & Platform | Service Model | Why Chosen |
|---|---|---|---|
| **Frontend (UI)** | Next.js App Router, React 19, Tailwind CSS, Recharts on **Vercel Hobby** | **PaaS** | Zero server upkeep, automatic HTTPS, global CDN, no cold-sleep timeouts |
| **Backend (API)** | Next.js Route Handlers as Serverless Functions on **Vercel Hobby** | **PaaS / Serverless** | Auto-scales per request, shares TypeScript domain engine, injects `VERCEL_GIT_COMMIT_SHA` for `/health` |
| **Database** | **Neon Free** Serverless PostgreSQL (`@neondatabase/serverless`) | **PaaS / DBaaS** | 1 GB free forever, no 7-day auto-pause, HTTP/SSL serverless driver ideal for edge/serverless functions |
| **Object Storage** | Not needed | — | All saved scenario inputs & estimates are compact JSONB records inside PostgreSQL |
| **Source Control & CI/CD** | **GitHub** (Public repo) connected to Vercel | **SaaS** | Automated build & deploy on every push, verifiable commit history |

**Stateless design:** Nothing is stored in server memory or local disk. Scenarios live in Neon PostgreSQL, and evaluator login sessions use stateless HMAC-SHA256 signed `HttpOnly` cookies (`src/lib/auth.ts`). No secrets exist in the repository.

---

## 4. Proof of Zero Cost

- **Vercel Hobby Plan** — Free tier (~100 GB bandwidth, 100 GB-hours functions, 100,000 invocations/month; pauses at limit, never billed).
- **Neon Free Plan** — Free tier (1 GB PostgreSQL storage, 100 compute-hours, scales to zero after 5 min idle, no expiry).
- **GitHub Free** — Public repository hosting.
- **No paid services, no trials, no card:** *I confirm no credit or debit card was entered on any platform, and no paid or pay-as-you-go plan was started.*

---

## 5. Scaling to 800 Users

If all **800 students** open CloudWise simultaneously:

- **What handles it smoothly:**
  - The core advisor UI (`/`, `/how-we-decide`), cost calculation engine, and elasticity simulator run **100% client-side** in the browser after the initial CDN load—serving static assets from Vercel's global edge CDN with near-zero backend load.
  - Stateless serverless functions (`POST /api/estimate`, `GET /health`) spin up concurrent isolated instances automatically without session stickiness.
- **What fails first:**
  - If all 800 users click **Save Scenario** or load `/scenarios` at the exact same second, **Neon Free's serverless Postgres connection concurrency & cold-start wake latency** (after scaling to zero) is the first bottleneck—followed by Vercel Hobby function invocation limits over sustained heavy traffic.
- **How elasticity handles it:**
  - Serverless compute adds horizontal instances automatically on demand and scales back to zero when idle.
  - Using Neon's **HTTP serverless driver** (`@neondatabase/serverless`) avoids classic TCP pool exhaustion.
  - At larger scale, adding a connection pooler (PgBouncer/Neon Pooler), short CDN cache headers on read-only scenario reports (`/scenario/[id]`), and rate-limiting writes (`POST /api/scenarios`) absorbs traffic spikes cleanly.

---

## 6. Setup and API

### Run Locally

```bash
git clone https://github.com/chaturvedianant928-jpg/CloudWise.git
cd CloudWise
npm install
cp .env.example .env.local
# Fill DATABASE_URL, EVAL_LOGIN_EMAIL, EVAL_LOGIN_PASSWORD, SESSION_SECRET in .env.local
npm run dev
```

Open `http://localhost:3000`.

### Environment Variables (from `.env.example`)

Names only — never commit real values:

- `DATABASE_URL` — Neon Postgres connection string for saved scenarios.
- `EVAL_LOGIN_EMAIL` — Email for the evaluator test account.
- `EVAL_LOGIN_PASSWORD` — Password for the evaluator test account.
- `SESSION_SECRET` — Random secret used to sign stateless HMAC-SHA256 session cookies.
- `VERCEL_GIT_COMMIT_SHA` — Optional local override for `/health` (injected automatically by Vercel).

### API Endpoints

| Method & Path | Purpose | Auth |
|---|---|---|
| `GET /health` | Mandatory check returning `{ "roll_no": "2500320100182", "problem": 2, "commit": "<7-char sha>" }` | Public |
| `GET /api/estimate` | Returns endpoint documentation and a sample JSON payload | Public |
| `POST /api/estimate` | Accepts workload JSON and returns full cost breakdown, recommendation, elasticity simulation, mixed plan, and break-even data | Public |
| `GET /api/scenarios` | Lists saved scenarios from Neon Postgres | Public |
| `POST /api/scenarios` | Validates, estimates, and persists a scenario; returns `{ id, url, scenario }` | Public |
| `GET /api/scenarios/{id}` | Returns one saved scenario by ID | Public |
| `DELETE /api/scenarios/{id}` | Deletes a saved scenario | Evaluator login |
| `POST /api/auth/login` | Verifies env credentials and sets stateless `HttpOnly` session cookie | Public |
| `POST /api/auth/logout` | Clears the session cookie | Public |
| `GET /api/auth/me` | Returns current evaluator auth status | Public |

#### Example `POST /api/estimate` Request

```bash
curl -X POST http://localhost:3000/api/estimate \
  -H "Content-Type: application/json" \
  -d '{
    "name": "College ERP",
    "users": 800,
    "storageGb": 250,
    "dataOutGb": 180,
    "needsOsControl": false,
    "dataMustStayOnCampus": true,
    "sharedWithCommunity": false,
    "hourlyRps": [15,10,8,8,10,20,45,95,180,260,310,290,210,240,280,250,170,110,80,65,50,35,25,18]
  }'
```

---

## 7. Important Links

- **Live demo (frontend):** `<ADD_VERCEL_URL_AFTER_DEPLOY>`
- **Health endpoint (`/health`):** `<ADD_VERCEL_URL_AFTER_DEPLOY>/health`
- **GitHub repository:** `https://github.com/chaturvedianant928-jpg/CloudWise`
- **Demo video (2–3 min):** `<ADD_UNLISTED_YOUTUBE_OR_DRIVE_LINK>`
- **Architecture diagram:** [`docs/architecture.svg`](docs/architecture.svg)

---

## 8. Declaration

I confirm this is my own individual work completed within the 48-hour hackathon window, using only free-tier cloud plans with no credit/debit card entered, and that I can explain every file and design decision in this repository.

**AI tools used:** AI coding assistance (Antigravity) was used to accelerate scaffolding, TypeScript boilerplate, Recharts UI components, documentation formatting, and architecture review. All code, calculations, parameters, and deployment steps have been reviewed and understood by me.
