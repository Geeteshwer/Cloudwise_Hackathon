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
| Full university roll number | `2500321540064` | COMPLETE |
| Short overview (≤ 15 words) | *"Recommends cloud models, compares fictional INR costs, simulates elastic scaling, and compares saved scenarios."* (14 words) | COMPLETE |
| GitHub repository URL | https://github.com/Geeteshwer/Cloudwise_Hackathon (verified `HTTP 200`, public) | COMPLETE |
| Live Vercel frontend URL | https://cloudwise-hackathon-9jqk.vercel.app (verified `HTTP 200`) | COMPLETE |
| Live health endpoint URL | https://cloudwise-hackathon-9jqk.vercel.app/api/health (live `HTTP 200`; redeploy + `STUDENT_ROLL_NO` needed for new fields) | OWNER ACTION REQUIRED |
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

| Check | Expected (Assignment) | Local Updated Code (`src/app/api/health/route.ts`) | Live Vercel (`301c781`) | Status |
|---|---|---|---|---|
| HTTP status | `200 OK` | `200 OK` (`Cache-Control: no-store, max-age=0`) | `200 OK` (`Cache-Control: no-store, max-age=0`) | COMPLETE |
| Problem number | `problem: 2` | `problem: 2` (plus legacy `problemNumber: 2`) | Only `problemNumber: 2` | OWNER ACTION REQUIRED (redeploy) |
| Full roll number | `roll_no: "2500321540064"` | `roll_no` read from `STUDENT_ROLL_NO` | Missing (only `rollNumberSuffix: "64"`) | OWNER ACTION REQUIRED (set env + redeploy) |
| Git commit hash | `commit: "<full 40-char SHA>"` | Full `VERCEL_GIT_COMMIT_SHA` (fallbacks: `GIT_COMMIT_SHA`, `GITHUB_SHA`) | Only 7-char `commitHash: "301c781"` | OWNER ACTION REQUIRED (redeploy) |
| Missing prod vars guard | Safe error (never `local-dev`) | Returns `503` naming missing key(s) only | N/A | COMPLETE |
| No secrets leaked | Zero credentials/env values | Confirmed clean | Confirmed clean | COMPLETE |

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

| Route / API | Local Prod Build | Live Vercel Status (`cloudwise-hackathon-9jqk.vercel.app`) |
|---|---|---|
| `/` | `HTTP 200` (static) | `HTTP 200` · HSTS, CSP, nosniff, DENY · no error |
| `/estimator` | `HTTP 200` (static) | `HTTP 200` · HSTS, CSP, nosniff, DENY · no error |
| `/how-we-decide` | `HTTP 200` (static) | `HTTP 200` · HSTS, CSP, nosniff, DENY · no error |
| `/costs` | `HTTP 200` (static) | `HTTP 200` · HSTS, CSP, nosniff, DENY · no error |
| `/scaling` | `HTTP 200` (static) | `HTTP 200` · HSTS, CSP, nosniff, DENY · no error |
| `/scenarios` | `HTTP 200` (static) | `HTTP 200` · HSTS, CSP, nosniff, DENY · no error |
| `/scenario/[id]` | Dynamic SSR (`await connection()`) | Skipped (0 existing production scenarios; no data mutated) |
| `/compare` | `HTTP 200` (static) | `HTTP 200` · HSTS, CSP, nosniff, DENY · no error |
| `/about` | `HTTP 200` (static) | `HTTP 200` · HSTS, CSP, nosniff, DENY · no error |
| `GET /api/health` | `HTTP 200` (with env vars) / `503` (missing prod env) | `HTTP 200` (`no-store`; matches pushed `301c781`, redeploy needed for new fields) |
| `POST /api/estimate` | Verified in smoke tests | Not invoked on prod in this read-only audit |
| `POST /api/scaling-simulation` | Verified in build/tests | Not invoked on prod in this read-only audit |
| `GET /api/scenarios` | `HTTP 200` (`total=0`) | `HTTP 200` (`no-store`, `success: true`, `total: 0`) |
| `GET/DELETE /api/scenarios/[id]` | Verified in build/tests | Not invoked on prod (read-only audit, 0 rows) |
| `GET /api/scenarios/compare` | Verified in build/tests | Not invoked on prod (read-only audit, 0 rows) |

---

## 6. Declarations & Confirmations Needed

| Declaration | Status | Action |
|---|---|---|
| **Proof of zero cost (no credit card entered / no paid plan)** | OWNER ACTION REQUIRED | Verify Vercel, Neon & GitHub billing settings and replace placeholder in `README.md` Section 4 |
| **Individual-work declaration** | OWNER ACTION REQUIRED | Confirm & add full roll number and date in `README.md` Section 8 |
| **AI tools disclosure** (ChatGPT & Antigravity) | COMPLETE | Review `README.md` Section 8 for accuracy before final push |
| **Pre-submission demo data** | OWNER ACTION REQUIRED | Optionally save 2–3 representative scenarios so evaluators see populated `/scenarios` and `/compare` views immediately |
