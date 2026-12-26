# CloudWise — Final Submission Checklist

Status legend:
- **COMPLETE** — Verified directly from code, automated checks, or live inspection.
- **NEEDS VERIFICATION** — Implemented locally; live production verification pending URL/check.
- **OWNER ACTION REQUIRED** — Requires input, confirmation, recording, or approval from the student/owner.

---

## 1. Required Submission Fields

| Field | Current Value / Evidence | Status |
|---|---|---|
| Project name | `CloudWise` | COMPLETE |
| Problem statement chosen | `2 — CloudWise` | COMPLETE |
| Student name | `Geeteshwer Vashishth` | COMPLETE |
| Full university roll number | Missing (only suffix `64` exists in code) | OWNER ACTION REQUIRED |
| Short overview (≤ 15 words) | *"Recommends cloud models, compares fictional INR costs, simulates elastic scaling, and compares saved scenarios."* (14 words) | COMPLETE |
| GitHub repository URL | https://github.com/Geeteshwer/Cloudwise_Hackathon (verified `HTTP 200`, public) | COMPLETE |
| Live Vercel frontend URL | Not stored in repo, git history, or `.vercel/` | OWNER ACTION REQUIRED |
| Live health endpoint URL | Pending live Vercel URL (`https://<domain>/api/health`) | OWNER ACTION REQUIRED |
| Demo video URL (2–3 min) | Script ready at [`docs/demo-script.md`](demo-script.md); video not yet recorded | OWNER ACTION REQUIRED |
| Evaluator test login required? | **No** — app has no authentication; all pages and `/scenario/[uuid]` links are publicly readable | COMPLETE |

---

## 2. Technical & Documentation Deliverables

| Deliverable | Details / Notes | Status |
|---|---|---|
| `README.md` (exact 8-section order) | Complete with overview, system params, architecture, zero-cost table, 800-user scaling, setup & API inventory, links, and declarations | COMPLETE |
| Architecture diagram (`.mmd`) | [`docs/architecture.mmd`](architecture.mmd) created & matches actual stack | COMPLETE |
| Architecture diagram (`.svg`) | [`docs/architecture.svg`](architecture.svg) created (visually verified) | COMPLETE |
| Architecture diagram (`.png`) | [`docs/architecture.png`](architecture.png) rendered at 2× DPR (visually verified, zero overlaps) | COMPLETE |
| Demo video script | [`docs/demo-script.md`](demo-script.md) covering 0:00–2:40 with transitions & speaking notes | COMPLETE |
| Local lint / typecheck / build / unit tests | Re-run at end of submission prep (see final report for exact results) | COMPLETE |
| Protected configs untouched | `src/config/rate-card.ts`, `src/config/variant.ts`, `src/config/app.ts` unmodified | COMPLETE |
| Personal variant mapping (suffix `64`) | Still awaiting official college mapping (`isMapped: false`, neutral identity multipliers) | OWNER ACTION REQUIRED |

---

## 3. Health Endpoint Audit (`GET /api/health`)

| Check | Expected (Assignment) | Actual (Local `src/app/api/health/route.ts`) | Status |
|---|---|---|---|
| HTTP status | `200 OK` | `200 OK` (`Cache-Control: no-store, max-age=0`) | COMPLETE |
| Problem number | `problem: 2` | `problemNumber: 2` *(field name mismatch)* | OWNER ACTION REQUIRED |
| Full roll number | `roll_no: "<full roll>"` | `rollNumberSuffix: "64"` *(missing full roll no. & field name mismatch)* | OWNER ACTION REQUIRED |
| Git commit hash | `commit: "<sha>"` | `commitHash: "local-dev"` locally / 7-char `VERCEL_GIT_COMMIT_SHA` on Vercel *(field name mismatch)* | OWNER ACTION REQUIRED |
| No secrets leaked | Zero credentials/env values | Confirmed clean | COMPLETE |
| Deployed health endpoint check | Same JSON on live Vercel URL | Live Vercel URL not provided yet | NEEDS VERIFICATION |

> Do **not** change `src/app/api/health/route.ts` until you supply the full university roll number and approve adding `roll_no`, `problem`, and `commit` (keeping existing keys alongside them for backwards compatibility with `HealthStatusCard.tsx`).

---

## 4. GitHub & Security Audit

| Item | Result | Status |
|---|---|---|
| Active branch | `main` (tracking `origin/main`) | COMPLETE |
| Remote origin | `https://github.com/Geeteshwer/Cloudwise_Hackathon.git` | COMPLETE |
| Repository visibility | Public (`HTTP 200` without auth) | COMPLETE |
| `.env.local`, `.neon`, `.vercel` ignored | Confirmed via `git check-ignore -v` | COMPLETE |
| Tracked env files | Only `.env.example` (placeholders only) | COMPLETE |
| Secrets in `.next/static/` | None detected (`NO_SECRETS_IN_CLIENT_BUNDLE`) | COMPLETE |
| Latest docs commit pushed? | Not pushed automatically per strict rules — manual push required after review | OWNER ACTION REQUIRED |
| Deployed commit matches `HEAD`? | Pending live Vercel URL & `/api/health` check | NEEDS VERIFICATION |

---

## 5. Deployment Route Audit (Live Vercel)

| Route / API | Local Prod Build | Live Vercel Status |
|---|---|---|
| `/` | `HTTP 200` (static) | NEEDS VERIFICATION |
| `/estimator` | `HTTP 200` (static) | NEEDS VERIFICATION |
| `/how-we-decide` | `HTTP 200` (static) | NEEDS VERIFICATION |
| `/costs` | `HTTP 200` (static) | NEEDS VERIFICATION |
| `/scaling` | `HTTP 200` (static) | NEEDS VERIFICATION |
| `/scenarios` | `HTTP 200` (static) | NEEDS VERIFICATION |
| `/scenario/[id]` | Dynamic SSR (`await connection()`) | NEEDS VERIFICATION |
| `/compare` | `HTTP 200` (static) | NEEDS VERIFICATION |
| `/about` | `HTTP 200` (static) | NEEDS VERIFICATION |
| `GET /api/health` | `HTTP 200` | NEEDS VERIFICATION |
| `POST /api/estimate` | Verified in smoke tests | NEEDS VERIFICATION |
| `POST /api/scaling-simulation` | Verified in build/tests | NEEDS VERIFICATION |
| `GET/POST /api/scenarios` | `HTTP 200` (`total=0`) | NEEDS VERIFICATION |
| `GET/DELETE /api/scenarios/[id]` | Verified in build/tests | NEEDS VERIFICATION |
| `GET /api/scenarios/compare` | Verified in build/tests | NEEDS VERIFICATION |

---

## 6. Declarations & Confirmations Needed

| Declaration | Status | Action |
|---|---|---|
| **Proof of zero cost (no credit card entered / no paid plan)** | OWNER ACTION REQUIRED | Verify Vercel, Neon & GitHub billing settings and replace placeholder in `README.md` Section 4 |
| **Individual-work declaration** | OWNER ACTION REQUIRED | Confirm & add full roll number and date in `README.md` Section 8 |
| **AI tools disclosure** (ChatGPT & Antigravity) | COMPLETE | Review `README.md` Section 8 for accuracy before final push |
| **Pre-submission demo data** | OWNER ACTION REQUIRED | Optionally save 2–3 representative scenarios so evaluators see populated `/scenarios` and `/compare` views immediately |
