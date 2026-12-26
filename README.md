# CloudWise

> **Problem Statement 2 — Cloud Service Model & Cost Advisor**

---

## 1. Project overview

- **Project name:** CloudWise
- **Problem chosen:** `2 — CloudWise`
- **Author:** Geeteshwer Vashishth (`B.Tech CSE-DS, 2nd Year`, ABES Engineering College)
- **Full university roll number:** `2500321540064`
- **Roll number suffix (configured in code):** `64` (`src/config/variant.ts`)
- **Project summary:** Recommends cloud models, compares fictional INR costs, simulates elastic scaling, and compares saved scenarios. *(14 words)*

---

## 2. System parameters

All system parameters and fictional rate-card values are centralized in **`src/config/rate-card.ts`**. Personal variant isolation is maintained separately in **`src/config/variant.ts`**.

### Official simulation parameters (`src/config/rate-card.ts` → `SYSTEM_PARAMETERS`)

| Parameter | Code Key | Value | Source File |
|---|---|---|---|
| Billing days per month | `billingDaysPerMonth` | `30` days | `src/config/rate-card.ts` |
| Monthly hours | `monthlyHours` | `720` hours (`30 × 24`) | `src/config/rate-card.ts` |
| Target utilisation | `targetUtilisation` | `0.7` (`70%`) | `src/config/rate-card.ts` |
| Minimum instances | `minInstances` | `1` | `src/config/rate-card.ts` |
| Scale-up delay | `scaleUpDelayHours` | `1` hour | `src/config/rate-card.ts` |
| Currency | `currency` / `currencySymbol` | `INR` / `₹` | `src/config/rate-card.ts` |
| Instance sizing formula | `calculateRequiredInstances` | `max(1, ceil(rps / (capacity × 0.70)))` | `src/lib/cost/shared.ts` |

### Official fictional rate card (`src/config/rate-card.ts` → `RATE_CARD` / `IAAS_TIERS`)

| Option | Price (INR) | Raw Capacity | Effective Capacity (70%) | Source |
|---|---|---|---|---|
| IaaS Small | `₹4/hour` | `100 req/s` | `70 req/s` | `IAAS_TIERS[0]` |
| IaaS Medium | `₹8/hour` | `200 req/s` | `140 req/s` | `IAAS_TIERS[1]` |
| IaaS Large | `₹16/hour` | `400 req/s` | `280 req/s` | `IAAS_TIERS[2]` |
| Reserved IaaS | `40% discount` (`× 0.60` multiplier) | Same as selected VM | Same as selected VM | `RATE_CARD.reservedIaas` |
| PaaS Instance | `₹6/hour` | `150 req/s` | `105 req/s` | `RATE_CARD.paas` |
| SaaS | `₹150/user/month` | `Unlimited` | `Unlimited` | `RATE_CARD.saas` |
| On-Premise | `₹2,40,000 / 36 mo + ₹3,000/mo` (`≈ ₹9,666.67/mo` base) | `400 req/s` | `280 req/s` | `RATE_CARD.onPremise` |
| Storage | `₹2/GB/month` | — | — | `RATE_CARD.storage` |
| Data Transfer Out | `₹5/GB` | — | — | `RATE_CARD.dataTransferOut` |

### Personal variant configuration (`src/config/variant.ts` → `STUDENT_VARIANT`)

| Field | Value | Notes |
|---|---|---|
| `rollNumberSuffix` | `"64"` | Last two digits of roll number |
| `isMapped` | `false` | Official mapping sheet not yet provided |
| `trafficMultiplier` | `1` | Neutral identity default |
| `targetUtilisationOverride` | `null` | Falls back to `0.7` |
| `scaleUpDelayOverrideHours` | `null` | Falls back to `1` |
| `storageMultiplier` | `1` | Neutral identity default |
| `dataTransferMultiplier` | `1` | Neutral identity default |

---

## 3. Technical architecture

### Architecture diagram

![CloudWise System Architecture](docs/architecture.png)

Source diagram files: [`docs/architecture.mmd`](docs/architecture.mmd) (Mermaid) · [`docs/architecture.svg`](docs/architecture.svg) (vector) · [`docs/architecture.png`](docs/architecture.png) (PNG).

### Component breakdown, deployment location, and cloud service model

| Layer | Technology | Deployed Where | Service Model | Why this model |
|---|---|---|---|---|
| **Frontend UI** | Next.js `16.5.3` (App Router), React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3`, Recharts `3.11.3`, Lucide React | **Vercel Hobby** (edge CDN + SSR) | **PaaS** | Managed build, HTTPS, preview deployments, and routing without managing OS/servers. |
| **Backend / API** | Next.js Route Handlers (`src/app/api/**`) | **Vercel Serverless Functions** | **FaaS / PaaS** | Stateless per-request execution; automatic scale-to-zero and zero idle server management. |
| **Business Logic** | Pure TypeScript modules (`src/lib/**`) + central config (`src/config/**`) | Bundled inside Vercel serverless runtime | **Application Code (on PaaS/FaaS)** | Decoupled from React so validation, recommendations, costs, scaling, and comparisons run identically server-side. |
| **Database** | **Neon PostgreSQL** accessed via Drizzle ORM (`drizzle-orm/neon-http`) + `@neondatabase/serverless` | **Neon Free Tier** (managed cloud Postgres, PgBouncer pooler) | **DBaaS (Managed PaaS)** | Automated TLS, pooled HTTP/serverless connections, zero VM/database administration. |
| **Object / File Storage** | *None implemented* | N/A | N/A | PDF comparison reports are generated purely client-side (`jsPDF` + `jspdf-autotable`) and downloaded directly by the browser. |
| **Source Control & CI** | Git + GitHub | **GitHub** (`Geeteshwer/Cloudwise_Hackathon`) | **SaaS** | Hosted version control triggering Vercel deployments on push. |

### Deployment model

- **Public Cloud:** CloudWise runs entirely on shared, multi-tenant managed public cloud platforms (**Vercel Hobby** and **Neon Free Tier**), with no private VPC hardware, on-premise servers, or community-cloud infrastructure.

### Statelessness, session, and data handling

- **Stateless API tier:** Every API route handler under `src/app/api/` holds zero in-memory user sessions, local files, or mutable server state between invocations.
- **Tab-local draft state:** `src/lib/storage/active-workload.ts` uses browser `sessionStorage` (`cloudwise:last-workload`, `cloudwise:last-estimate`) strictly to carry active estimator inputs across `/estimator`, `/costs`, and `/scaling` within the same browser tab.
- **Persistent state:** Saved scenarios are written exclusively to Neon PostgreSQL (`workloads` and `scenarios` tables in `src/db/schema.ts`, linked by foreign key `workload_id` with `ON DELETE CASCADE`). Dynamic routes and APIs return `Cache-Control: no-store, max-age=0`.
- **Server-side integrity:** `POST /api/scenarios` always recomputes recommendation, cost, and scaling snapshots on the server rather than trusting client-submitted totals (`src/lib/scenarios/service.ts`).
- **Public sharing model:** No authentication layer is implemented. Anyone holding a valid `/scenario/[uuid]` URL can view that saved scenario directly via Server Component SSR (`await connection()` ensures request-time database reads).
- **Security hardening (`next.config.ts` & `src/lib/security/http.ts`):** Security headers (`Content-Security-Policy`, `Strict-Transport-Security` in prod, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`), `poweredByHeader: false`, 64 KB JSON payload limit, strict UUID & pagination clamping, batched SQL `IN (...)` comparison queries, and sanitized server error logging (`logSafeServerError`, never logging SQL/params/credentials).

---

## 4. Proof of zero cost

> [!IMPORTANT]
> **Owner confirmation required:**
> `[OWNER_ACTION_REQUIRED: Confirm whether a credit card was entered or any paid plan/trial was started on Vercel, Neon, or GitHub before replacing this placeholder with: "No credit card was entered and no paid plan was started."]`

| Service | Role in CloudWise | Plan Category | Credit Card / Trial Credit Notes |
|---|---|---|---|
| **Vercel Hobby** | Frontend hosting, CDN & serverless API routes | Free tier (non-commercial personal/hobby) | Free tier; no paid add-ons configured in repo. `[OWNER_CONFIRM: Confirm Hobby plan & no payment method added]` |
| **Neon Free Tier** | Managed PostgreSQL + PgBouncer pooler | Free tier | Free tier (storage/compute quotas apply); no paid extensions in `neon.ts`. `[OWNER_CONFIRM: Confirm Free plan & no payment method added]` |
| **GitHub** | Git repository & push-to-deploy source | Free tier (public repository) | Public repo verified `HTTP 200` unauthenticated. `[OWNER_CONFIRM: Confirm no paid GitHub plan]` |
| **Open-source npm packages** | Next.js, React, Drizzle, Recharts, jsPDF, Lucide, Tailwind | Free / MIT / Apache-licensed OSS | No paid SDKs, paid LLM APIs, or metered third-party API keys used (`package.json`). |

*Note: CloudWise intentionally uses **zero** paid services, **zero** paid APIs (no live AWS/Azure/GCP billing APIs, no OpenAI/paid LLM APIs), and **zero** free-trial credits referenced in code.*

---

## 5. Scaling to 800 users

> [!NOTE]
> CloudWise has **not** been load-tested against 800 real concurrent users. The analysis below distinguishes **what the codebase currently implements** from **realistic bottlenecks and proposed future improvements**.

### A. What is implemented today

1. **Static page CDN caching:** Static App Router pages (`/`, `/about`, `/estimator`, `/how-we-decide`, `/costs`, `/scaling`, `/scenarios`, `/compare`) are prerendered at build time (`next build` marks them `○ Static`), so page asset loads are served directly from Vercel's edge CDN without hitting Node.js or PostgreSQL.
2. **Stateless serverless APIs:** `POST /api/estimate` and `POST /api/scaling-simulation` run pure in-memory math with **zero database calls**, keeping compute latency minimal and horizontally scalable across Vercel serverless invocations.
3. **HTTP-based pooled PostgreSQL access:** `src/db/index.ts` uses `@neondatabase/serverless` (`neon-http`) targeting the pooled `DATABASE_URL` (`-pooler` hostname), avoiding persistent TCP socket exhaustion across ephemeral serverless containers.
4. **Batched comparison queries & slim list queries:** `listScenarioRecords()` extracts only required JSONB fields via SQL projection rather than transferring full 24-hour simulation blobs; `getScenarioDetailsByIds()` uses a single parameterized `IN (...)` query rather than N+1 queries.
5. **Payload and pagination bounds:** `readBoundedJson()` caps POST bodies at **64 KB** (`HTTP 413`), and `parsePaginationParams()` clamps `limit` to `1–100` and `offset` to `0–100,000`.

### B. What would happen if 800 students hit CloudWise simultaneously

| Traffic Scenario | Likely Behavior & Bottleneck | Potential Failure / Degradation |
|---|---|---|
| **Browsing pages & running `/estimator`, `/costs`, `/scaling`** | CDN serves static bundles smoothly; `POST /api/estimate` and `POST /api/scaling-simulation` scale horizontally across Vercel serverless instances with zero DB load. | Occasional cold starts (~hundreds of ms) and Vercel Hobby concurrent execution / CPU / bandwidth burst throttling if all 800 submit requests within the same second. |
| **800 opening `/scenarios` or `/scenario/[id]` simultaneously** | Every request queries Neon PostgreSQL (`no-store, max-age=0`). Even with PgBouncer and `neon-http`, burst read QPS + JSONB deserialization hits Neon Free Tier CU (compute unit) limits and can queue requests. | Elevated API latency, Neon compute wake-up delay (if scaled to zero), or HTTP `500` / timeout errors if DB compute or Hobby concurrency quotas saturate. |
| **800 clicking `Save Scenario` (`POST /api/scenarios`) at once** | Each save runs 2 sequential HTTP SQL writes (`workloads` insert + `scenarios` insert with full JSONB blobs) plus server-side recomputation. Neon Free Tier has modest write throughput and storage caps. | Higher tail latency, partial cleanup risk on failed second inserts, rapid growth of Free Tier storage quota, and potential `429`/quota suspension if compute-hour limits are exhausted. |
| **Abuse / accidental tight polling** | **No distributed API rate limiter is currently implemented** (in-memory limiters do not work reliably across serverless instances). | Repeated requests to `/api/scenarios` or `/api/scenarios/compare` could exhaust Neon compute hours or Vercel Hobby invocation quotas. |

### C. Proposed future architecture improvements (NOT yet implemented)

- **Distributed rate limiting:** Add Upstash Redis (`@upstash/ratelimit`) or Vercel WAF rules in front of `/api/scenarios*`, `/api/estimate`, and `/api/scaling-simulation`.
- **Short-TTL edge/data caching:** Cache immutable saved scenario detail reads (`GET /scenario/[id]`, `GET /api/scenarios/[id]`) with `Cache-Control` / `s-maxage` or Redis invalidation on `DELETE`.
- **Atomic writes:** Use a database transaction (via Neon WebSocket `Pool` driver when needed) or PostgreSQL stored function so `workloads` + `scenarios` insert atomically in one round trip.
- **Query & storage optimization:** Add cursor pagination, retention/TTL cleanup for anonymous scenarios, and a materialized summary column on `scenarios` to avoid JSONB operator casts during listing.
- **Async queue for bulk writes:** Buffer non-blocking save/analytics tasks behind a queue if sustained write spikes exceed DB write capacity.
- **Upgraded tiers for production events:** For scheduled 800-user exams/events, upgrade Vercel and Neon compute capacity (higher CU ceiling, disable scale-to-zero) and run a real k6/Artillery load test beforehand.

---

## 6. Setup and API

### Prerequisites

- **Node.js** `20+` (verified locally on `v26.14.0` with native TS stripping for unit tests)
- **npm** (included with Node.js)
- **Neon PostgreSQL** project (Free Tier) for scenario persistence

### Installation & local development

```bash
git clone https://github.com/Geeteshwer/Cloudwise_Hackathon.git
cd Cloudwise_Hackathon
npm install

# Copy env template and fill in your Neon connection strings (never commit .env.local)
cp .env.example .env.local

# Push / apply Drizzle migrations to your database
npm run db:migrate

# Start local development server
npm run dev
```

### Build, lint, typecheck, and test commands

```bash
npm run lint          # ESLint check
npx tsc --noEmit      # Strict TypeScript check
npm run build         # Production Next.js build (Turbopack)
npm run start         # Serve production build locally
npm run db:generate   # Generate SQL migrations from src/db/schema.ts
npm run db:migrate    # Apply migrations using DATABASE_URL_UNPOOLED
```

Unit tests live under `src/lib/**/__tests__/*.test.ts` (6 suites, **53 tests** covering recommendation rules, cost calculations, elastic scaling, scenario validation, comparison logic, and security HTTP helpers). Note: `package.json` does not define an `npm test` script; tests are run via Node's built-in test runner (`node --test`) after rewriting `@/` path aliases to relative `.ts` paths.

### Environment variables (from `.env.example` — values intentionally omitted)

| Variable Name | Required | Where Used | Purpose |
|---|---|---|---|
| `DATABASE_URL` | **Yes** (for scenarios & DB) | Vercel runtime & local dev (`src/db/index.ts`) | Pooled Neon PostgreSQL connection string (`-pooler.` hostname) |
| `DATABASE_URL_UNPOOLED` | Migrations only | Local CLI (`drizzle.config.ts`, `src/db/migrate.ts`) | Direct unpooled Neon connection string for schema DDL |
| `NEXT_PUBLIC_APP_URL` | Optional | Client/share URL config | Public base URL override (defaults to `window.location.origin` in browser) |
| `STUDENT_ROLL_NO` | **Yes** (production) | `src/app/api/health/route.ts` | Full university roll number returned as `roll_no` by `GET /api/health` |
| `GIT_COMMIT_SHA` | Optional | `src/app/api/health/route.ts` | Manual full commit SHA override (Vercel sets `VERCEL_GIT_COMMIT_SHA` automatically) |

### API endpoints (extracted from `src/app/api/**/route.ts`)

All endpoints require **no authentication** and return JSON with structured status codes. Dynamic routes send `Cache-Control: no-store, max-age=0`.

| Method & Path | Purpose | Auth | Request Format | Response Behavior |
|---|---|---|---|---|
| `GET /api/health` | Backend liveness, required evaluation fields (`roll_no`, `problem`, `commit`), variant status & legacy fields | None | No body | `200`: `{ status, application, version, roll_no, problem, commit, problemNumber, rollNumberSuffix, variant, commitHash, timestamp }` · `503`: safe error if required production env vars are missing |
| `POST /api/estimate` | Validate workload, generate service/deployment recommendation & 5-way monthly cost comparison | None | JSON `WorkloadInput` (max `64 KB`) | `200`: `{ ok: true, workload, recommendation, costComparison, generatedAt }` · `400`: invalid JSON / validation failure · `413`: > 64 KB · `500`: safe generic error |
| `POST /api/scaling-simulation` | Run causal 24-hour Fixed vs Elastic scaling simulation (1h lag, SLA breaches) | None | JSON `WorkloadInput` or `{ workload, profileId }` (`iaas-small` \| `iaas-medium` \| `iaas-large` \| `paas`), max `64 KB` | `200`: `{ ok: true, workload, simulation, generatedAt }` · `400`: invalid input / `profileId` · `413`: > 64 KB · `500`: safe generic error |
| `GET /api/scenarios` | Paginated summary list of saved scenarios from Neon PostgreSQL | None | Query: `limit` (default `20`, clamped `1–100`), `offset` (default `0`, clamped `0–100000`) | `200`: `{ success: true, scenarios, total, limit, offset }` · `500`: safe generic error |
| `POST /api/scenarios` | Validate payload, recompute recommendation/cost/scaling server-side, persist to Neon DB | None | JSON `{ title?, description?, workload, computeProfileId? }` (max `64 KB`) | `201`: `{ success: true, scenarioId, scenarioUrl, createdAt }` · `400`: validation/engine error · `413`: > 64 KB · `500`: safe generic error |
| `GET /api/scenarios/[id]` | Fetch one complete saved scenario (used for public UUID sharing) | None | Path param: UUID `id` | `200`: `{ success: true, scenario }` · `400`: invalid UUID · `404`: not found · `500`: safe generic error |
| `DELETE /api/scenarios/[id]` | Delete a scenario and clean up its orphaned `workloads` row | None | Path param: UUID `id` | `200`: `{ success: true, deletedId }` · `400`: invalid UUID · `404`: not found · `500`: safe generic error |
| `GET /api/scenarios/compare` | Batch-fetch 2–4 unique saved scenarios in one SQL `IN (...)` query and compute deterministic verdict | None | Query: `ids=uuid1,uuid2[,uuid3,uuid4]` | `200`: `{ success: true, scenarios, report }` · `400`: <2, >4, duplicate, or invalid UUID · `404`: missing/deleted scenario IDs · `500`: safe generic error |

### Frontend routes (`src/app/**/page.tsx`)

| Route | Purpose |
|---|---|
| `/` | Dashboard overview, live saved-scenario KPIs, suite cards, engine parameters, simulation rate card |
| `/estimator` | Workload Configuration Console, 5 presets, 24-hour Recharts traffic editor, inline recommendations & costs |
| `/how-we-decide` | Transparent documentation of every deterministic service/deployment rule + live worked examples |
| `/costs` | Five-way monthly cost analysis, stacked bar chart, IaaS VM tier matrix, methodology notes |
| `/scaling` | 24-hour Elastic Scaling Simulator, SLA breach warnings, 3 interactive charts, hour-by-hour trace |
| `/scenarios` | Saved scenarios workspace with search, service-model filter chips, share & delete actions |
| `/scenario/[id]` | Public shareable scenario report loaded directly from Neon PostgreSQL |
| `/compare` | Side-by-side comparison of 2–4 saved scenarios, decision leaders, 4 charts, client-side PDF export |
| `/about` | Platform overview, capabilities, simulation methodology, and technology stack |

---

## 7. Important links

| Resource | Link | Status |
|---|---|---|
| **GitHub repository** | https://github.com/Geeteshwer/Cloudwise_Hackathon | Verified (`HTTP 200`, public) |
| **Live frontend (Vercel)** | https://cloudwise-hackathon-9jqk.vercel.app | Live (`HTTP 200`) |
| **Live health endpoint** | https://cloudwise-hackathon-9jqk.vercel.app/api/health | Live (`HTTP 200` — redeploy needed for updated fields) |
| **Demo video (2–3 min)** | `[OWNER_ACTION_REQUIRED: Paste recorded demo video link]` | Not yet recorded |
| **Demo script** | [`docs/demo-script.md`](docs/demo-script.md) | Ready |
| **Submission checklist** | [`docs/submission-checklist.md`](docs/submission-checklist.md) | Ready |

---

## 8. Declaration

### Individual-work declaration

`[OWNER_ACTION_REQUIRED: Confirm and sign]`

> I declare that this submission represents my individual hackathon project, subject to the AI assistance disclosed below.
>
> **Name:** Geeteshwer Vashishth · **Roll No.:** `2500321540064` · **Date:** `[Insert submission date]`

### AI tools disclosure

AI development assistants were used transparently during this project — the author did **not** write every line of code without AI assistance:

- **ChatGPT:** Used for planning, reviewing hackathon requirements, clarifying cloud computing concepts, structuring phase prompts, and reviewing documentation/viva explanations.
- **Antigravity (AI coding agent):** Used for inspecting the repository, scaffolding and iterating on Next.js App Router pages, TypeScript calculation engines, Drizzle ORM schema/migrations, security hardening, UI redesign, automated unit tests, SVG/PNG architecture diagram generation, and submission documentation.

All generated code, calculations, database migrations, and documentation should be reviewed and understood by the author prior to final evaluation and viva.
