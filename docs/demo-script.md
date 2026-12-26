# CloudWise — Demo Video Script (2–3 Minutes)

> **Recording status:** Script ready · **Video link:** `[OWNER_ACTION_REQUIRED: Record video and add URL to README.md and submission form]`
>
> **Recommended setup:** 1080p screen capture, dark or light theme chosen consistently, browser zoom 100%, database pre-seeded with 2–3 sample scenarios so `/scenarios` and `/compare` load immediately without waiting during the recording.

---

## Timed Recording Outline (Total: ~2 min 40 sec)

### 0:00–0:15 — Introduce CloudWise and the problem
- **Screen:** Start on `/` (Dashboard hero section: *"Cloud infrastructure, intelligently optimized."*). Briefly scroll to show the live KPI strip and Infrastructure Intelligence suite.
- **Transition:** Smoothly move cursor toward the sidebar and click **Workload Estimator**.
- **Speaking script:**
  > "Hi, I'm Geeteshwer Vashishth. This is **CloudWise**, my solution for Problem Statement 2 — a cloud infrastructure intelligence and cost advisor that helps startups pick the right service model, deployment model, and scaling strategy using the official INR simulation rate card, deployed on Vercel with Neon PostgreSQL."

### 0:15–0:40 — Demonstrate workload estimation and traffic pattern
- **Screen:** On `/estimator`, show the 5 illustrative workload templates (e.g., click **Food Delivery** or **E-commerce** to show dual-peak / high-egress curves updating). Edit one or two hourly traffic inputs in the 24-hour grid so the Recharts area chart and derived peak/average stats visibly update. Click **Validate & Recommend**.
- **Transition:** Scroll down to the Recommendation Panel.
- **Speaking script:**
  > "In the Workload Estimator, teams can start from five realistic presets or configure every parameter manually. Editing any hour of the 24-hour traffic curve updates the live chart and keeps average and peak request rates synchronized. When I submit, CloudWise validates every field and runs our deterministic rule engine."

### 0:40–1:05 — Demonstrate cloud recommendation and explain the result
- **Screen:** Highlight the **Service Model** card (`IaaS`, `PaaS`, or `SaaS`), **Deployment Model** card (`Public`, `Private`, `Hybrid`, or `Community`), matched rule IDs, assumptions, advantages, trade-offs, and rejected alternatives. Briefly open `/how-we-decide` (new tab or nav click) to show the transparent rule tables.
- **Transition:** Return to `/estimator` and click **Calculate Cost** (or click **Cost Analysis** `/costs`).
- **Speaking script:**
  > "Instead of a black box, every recommendation shows the exact rule that matched, precedence notes when requirements conflict, and why alternative models weren't chosen. All rules are openly documented on the How Decisions Work page."

### 1:05–1:30 — Show five-way cost comparison
- **Screen:** On `/costs`, highlight the cheapest-option banner, the 5 comparison cards (`On-Demand IaaS`, `Reserved IaaS -40%`, `PaaS`, `SaaS`, `On-Premise`), the stacked bar chart separating Compute, Storage, and Data Transfer, and the IaaS VM tier matrix (Small vs Medium vs Large). Mention this calls the live `POST /api/estimate` serverless API.
- **Transition:** Click **Scaling Simulator** (`/scaling`) in the sidebar.
- **Speaking script:**
  > "Cost Analysis calls our live `POST /api/estimate` API and compares all five options apples-to-apples over 720 hours per month. Compute, storage, and egress are broken out separately, alongside the exact VM count required at 70% target utilisation."

### 1:30–1:55 — Demonstrate elastic scaling simulation
- **Screen:** On `/scaling`, show the SLA breach warning banner (pick a spiky preset like **Food Delivery** if needed to visibly demonstrate the 1-hour scale-up delay!). Point out the 3 Recharts visualizations (Traffic vs Capacity, Instance Scaling, Fixed vs Elastic Cost) and scroll briefly over the hour-by-hour trace table.
- **Transition:** Click **Save Scenario** (or switch to `/scenarios` showing saved records).
- **Speaking script:**
  > "The Elastic Scaling Simulator replays the 24-hour curve causally with a strict 1-hour scale-up delay and a minimum floor of 1 instance. Here you can see exactly where demand outpaces available capacity during sudden spikes — quantifying both compute savings and SLA breach trade-offs."

### 1:55–2:20 — Show saving and comparing scenarios
- **Screen:** Save a scenario (showing the generated `/scenario/[uuid]` shareable URL dialog), briefly open `/scenarios` showing the search/filter toolbar and saved cards, then navigate to `/compare`, select 2–3 saved scenarios, click **Compare Selected**, show the Decision Verdict + 4 charts + side-by-side matrix, and click **Export PDF Report**.
- **Transition:** Briefly open `/api/health` in another tab (or show the Health card on `/`).
- **Speaking script:**
  > "Every scenario is recalculated server-side and persisted in Neon PostgreSQL with Drizzle ORM, producing a shareable public UUID link. In Compare Scenarios, I can benchmark 2 to 4 saved scenarios side by side, inspect deterministic decision leaders, and export a formatted PDF report directly in the browser."

### 2:20–2:40 — Show architecture, live deployment and conclusion
- **Screen:** Show the live `/api/health` JSON response (confirming `status: "ok"`, problem number, and commit hash) and display `docs/architecture.png` (or GitHub README).
- **Speaking script:**
  > "Under the hood, CloudWise is completely stateless on Vercel with pooled HTTPS connections to Neon PostgreSQL, security headers, bounded payload validation, and zero paid services. Thank you for watching!"

---

## Pre-Recording Checklist
- [ ] Pre-seed 2–3 clean scenarios in Neon PostgreSQL so `/scenarios` and `/compare` demonstrate rich comparisons immediately.
- [ ] Confirm browser bookmarks/tabs don't expose `.env.local`, database URLs, or personal emails.
- [ ] Test audio level and keep recording under **3:00**.
- [ ] Upload video (YouTube Unlisted / Google Drive public-view) and paste the verified URL into `README.md` and `docs/submission-checklist.md`.
