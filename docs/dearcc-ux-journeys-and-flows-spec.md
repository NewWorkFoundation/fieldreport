# dearCC: UX Journeys and 5 Core UX Flows

Product UX spec for [dearCC](https://www.dearcc.org/) (a free 501(c)(3) program of New Work Foundation), built on `job_serve` (`job-index-fix-pipeline-spec.md`) and aligned to `dearcc-ai-uncertainty-tailoring-spec.md`, `f_assets/dearcc-brand-rules.md`, and `f_assets/design-system/DESIGN.md`.

Tagline: Own your future.

---

## 0. Non-negotiable UX rules (from `DESIGN.md`)

Every screen in all 5 flows obeys these constraints:

1. **One focal point per screen.** One clear thing to read, one obvious thing to press. White (`#FFFFFF`) ground on every product screen.
2. **Primary controls are black (`#000000`) with white text. Coral (`#FF5A3D`) marks state only** (current step, open module, live `Fresh 48h` dot, active tab, desktop hover). Max 1 to 2 coral moments per screen. Never coral small text on white/paper; never coral buttons.
3. **Three type sizes only:** `--t1` 27px/700 (one centred screen headline), `--t2` 14px (body, inputs, 700 labels, row titles), `--t3` 11.5px (meta, badges, stepper, hints, ghost actions). Inter everywhere; JetBrains Mono for tabular numbers, wages, and SOC codes.
4. **Never disable a button.** Keep controls live. On missing input, press triggers inline ink outline, a top summary line, and a plain message explaining what is missing and why.
5. **Direction, not one job.** Target `"Marketing roles, companies like HubSpot"`, never `"Marketing Associate at HubSpot"`.
6. **Private PDF, no share card.** Game plans are evidence someone needs a job; nobody posts that.
7. **Voice:** Always `dearCC` in prose (`dear[CC]` logo lockup only), zero em-dashes, sentence case, no "risk"/"safe"/"good"/"bad", no unearned warmth ("You're on the list", never "We've got you"), no self-deprecating labels ("Not sure? Take a quick quiz", never "I'm not sure yet").
8. **Mascot:** CC the chinchilla appears only at transition/payoff moments (analysis, reveal, confirmation), never in the logo, never on a form screen, and at most once per screen.
9. **Shape & spacing:** 12px cards, 8px controls, 6px chips/badges, 999px circular dots/avatars only. No pills, no shadows, no gradients, no colored accent rails. Use 36px vertical category breaks between distinct offers.

---

## 1. The 4 UX Journeys

Grounded in the real member stories on `dearcc.org` (burned-out seniors, first-gen community-college transfers, stalled grads, and undecided undergrads) and the real market friction in our Neon data (38.2% stale postings >60 days, 6.5x senior-to-entry AI-mention gap, 98.8% internship SOC dropoff).

### Journey A: The Burned-Out Applicant ("200 applications, AI bot interviews, zero callbacks")

- **Who:** Graduating senior or recent grad (e.g., Marketing, CS, Accounting) who has sent 100+ cold applications on LinkedIn/Indeed and feels demoralized.
- **Trigger:** Lands on `dearcc.org` from press (The Atlantic), social, or peer referral.
- **Arc across dearCC:**
  1. Enters **Flow 2 (Build My Game Plan)** directly from `dearcc.org`.
  2. Pastes 2 to 3 recent job titles/links; **Search Diagnostic** reveals their applications are hitting 60+ day ghost listings and 10,000+ employee portals.
  3. Sees the **AI Bar** for their direction (31.2% of senior roles mention AI vs. 4.8% of entry JDs) and switches to a **Fresh-48** queue of 50 to 500 person funded companies.
  4. Launches **Flow 3 (Live-JD-to-Interview-Build)** to make one weekend proof project with free dearCC credits.
  5. Enters **Flow 5 (Weekly Fresh-48 & Community Tear-Down)** to post the project in dearCC Slack for mentor feedback and apply to 5 fresh roles every Monday.
- **Success moment:** First interview where they walk the hiring team through a live project they built instead of defending a thin resume.

### Journey B: The Uncertain Major ("Did AI close my field?")

- **Who:** College junior, senior, or recent grad searching Google for whether their major still hires in their city.
- **Trigger:** Organic search lands on Field Report (`/results/:cip` or `/results/:cip/:zip`).
- **Arc across dearCC:**
  1. Enters **Flow 1 (Major-to-Live-Doorway)**, enters major and ZIP.
  2. Reads AOI **The Door** ("Harder to get in, better once you are"), without panic language, and immediately sees live `openings_deduped` employers still hiring juniors in their metro.
  3. Explores **Adjacent Doors** (e.g., CS/Data grad discovers **Forward Deployed Engineering** at 30.1% remote and $90.7K entry pay; Accounting grad compares `13-2011` Rising ceiling vs. `43-3031` Flat ceiling).
  4. Clicks **Build my game plan** (enters **Flow 2**) with their chosen direction and metro pre-filled.
- **Success moment:** Shifts from macro AI anxiety to a concrete direction + 10 verified local/remote employers.

### Journey C: The First-Gen / Community-College Launcher ("No insider network, need proof over pedigree")

- **Who:** Community-college student, transfer student, or first-gen grad looking for an internship or first full-time role without family referrals.
- **Trigger:** Sees the zero-auth dearCC embed on a department website, career-center page, or workforce-board QR code.
- **Arc across dearCC:**
  1. Enters **Flow 4 (Campus & Internship Rescue)** with zero login wall.
  2. Sees live internships (`role_kind = internship`, recovering the 98.8% missed by `mapping-v2`) and no-prior-experience full-time openings, with transparent pay or RPP-adjusted employer anchors so they do not under-ask.
  3. Clicks direct ATS `Apply on company site` on 2 roles, then crosses the 36px break to **Build my game plan** (**Flow 2** -> **Flow 3** free AI credits -> **Flow 5** dearCC Slack).
- **Success moment:** Lands an internship or entry interview without paying for software or relying on an alumni network.

### Journey D: The Stalled Searcher Un-Sticking ("Applying for months, need timing and feedback")

- **Who:** Existing dearCC member who has a resume and direction, has been searching 3 to 12 months, and needs better timing and sharper feedback.
- **Trigger:** Weekly Monday Fresh-48 email or Wednesday dearCC Slack surge drop.
- **Arc across dearCC:**
  1. Enters **Flow 5 (Weekly Fresh-48 & Community Tear-Down)**.
  2. Spots a local 14-day **Hiring Surge** (a mid-size company adding 10+ roles in their metro, staffing noise stripped).
  3. Opens the live role drawer (**Flow 1**) to check posting age, pay anchor, and top recurring requirements, then tunes their project walkthrough (**Flow 3**) and submits a weird interview question to **Ask CC**.
- **Success moment:** Stops doom-scrolling job boards; runs a sustainable 2-hour weekly rhythm backed by mentors.

---

## 2. The 5 Core UX Flows

### Flow 1: Major-to-Live-Doorway (Field Report)

**Purpose:** Turn macro AI uncertainty into live, local, deduped entry-level openings and adjacent directions.
**Routes:** `/` -> `/results/:cip/place` -> `/results/:cip/:zip` (and `/v4/map/:cip`, `/v4/compare/:cip/:zipA/:zipB`).
**Data sources:** `job_serve.market_counts`, `job_serve.serving_active`, `public/data/ai-impact.json`, `public/data/unobvious-paths.json`, `job_serve.employer_pay_anchors`.

| Step | Screen & focal point | Primary action (black) & coral state (max 1 to 2) | Edge, error & blind-spot states |
|---|---|---|---|
| **1.1 Pick major or track** | Centred `--t1` headline: `See who is hiring your major`. Single `paper` (`#F1F1F1`) search input with example placeholder `Computer Science, Accounting, or Marketing`, plus 4 square-corner (`6px`) track chips for dearCC's spotlight tracks (`Marketing`, `Accounting`, `Software engineering`, `Forward deployed`). | Black CTA: **Check my field**. Coral state: selected track chip border only. | Pressing CTA with empty input keeps button live and renders an ink-outlined inline error: `Pick a major or one of the four tracks so we know which roles to pull.` |
| **1.2 Pick place** | Centred `--t1` headline: `Where are you looking?` ZIP input (`placeholder: 94107`) + 6 quick metro buttons + `Remote only` toggle. | Black CTA: **Open my field report**. Coral state: active `Remote only` or metro selection. | Invalid ZIP shows inline ink error (`Enter a 5-digit U.S. ZIP code, or choose Remote only.`). If ZIP resolves to one of the 11 broken cities before Phase A ships, display a 1px bordered notice and widen automatically to state/adjacent metros. |
| **1.3 The Field Report** | Compact summary strip in JetBrains Mono: `Entry pay`, `Openings (deduped)`, `Growth vs. replacement`. Immediately below: **The Door** card (AOI barrier/premium plain-English heading, never "risk"/"safe", zero 2x2 chart) + 4 max display groups + **Adjacent doors** (`unobvious-paths.json` + live counts). | Black CTA on each group: **Open live openings**. Coral state: single `999px` coral dot beside `Fresh 48h` count. | Thin sector (<0.50x rep, e.g., K-12 Education 0.20x, Construction 0.25x, Government 3.8%): render a 1px bordered coverage note directly under the list with exit-ramp links (state school boards, USAJOBS, GovernmentJobs). Never render an unexplained zero. |
| **1.4 Live Openings Drawer** | Inline expandable panel (not a separate job-board site) listing up to 25 `Entry Level`, `No Prior Experience Required`, and `Internship` rows from `job_serve.serving_active` (matched by `field_report_soc` OR `search_vector` + `dearcc_track`). Each row shows: Title, Company (`company_size` chip if <500), City/Setting, `Posted Xd ago`, Pay (disclosed or `Est. from employer (CO/NY)` RPP anchor, or muted `Pay not listed`), and direct ATS link. | Row action: `Apply on company site` (opens `apply_url` directly). Below a **36px category break**: Black CTA **Build my game plan for this direction**. | Default filter hides `ghost_risk = high` (>60d) with a quiet toggle `Show 42 older listings (60+ days)`. Never default-filter by disclosed salary (protects LA/OK/TX/GA/AL seekers). Page-level **Receipts** toggle reveals snapshot date (`20261217A`), dedupe rule, and SOC/CBSA coverage. |

**Exit metric:** Report-to-ATS click rate (>=18%) and Field Report-to-Game Plan handoff rate (>=25%).

---

### Flow 2: Build My Game Plan & Search Diagnostic

**Purpose:** Diagnose why a seeker's search is stalling in the AI market, set a realistic direction, and produce a private, concrete weekly plan.
**Product lockup:** `dear[CC]` (19px/900) `|` `game plan` (`--t3`/600 black).
**Chrome:** Full-width 4-step stepper on a 1px hairline (`1. Direction` -> `2. Search check` -> `3. AI bar` -> `4. Your plan`). Past steps = solid ink; current step = coral disc + bold label; future = gray.

| Step | Screen & focal point | Primary action (black) & coral state | Data & edge states |
|---|---|---|---|
| **2.1 Set your direction** | Centred `--t1`: `Build your game plan`. Two `paper` (`#F1F1F1`) fields: (1) Target direction (`placeholder: Marketing roles, companies like HubSpot`) with ghost link `Not sure? Take a quick quiz`; (2) City or ZIP (`placeholder: Chicago or Remote`). Optional field: `Paste 1 to 3 roles you applied to recently` (`placeholder: Junior Analyst at Deloitte`). No CC mascot on form screens. | Black CTA: **Continue to search check**. Coral state: step 1 disc only. | Optional recent-roles field stays strictly optional everywhere. Missing direction triggers inline ink error: `Add a direction (or take the 60-second quiz) so we can match live openings.` |
| **2.2 Search check (Diagnostic)** | Brief analysis transition (CC the chinchilla appears ONCE here, then hides). Reveals 3 blunt, data-backed findings from `job_serve.lifecycle` + `serving_active`: (a) Ghost-job exposure (`2 of 3 pasted roles have been open 60+ days`), (b) Company-size bottleneck (`60% of listings are 10,000+ employee portals; 34 funded 50-to-500 person teams are hiring your direction in your metro`), (c) Local vs. adjacent supply (live `openings_deduped` + remote share). | Black CTA: **See the AI bar for my roles**. Coral state: step 2 disc. | If user skipped pasting prior applications, skip personal ghost check and show metro-level benchmark (`38% of postings in this feed are 60+ days old. Your plan filters them out.`). |
| **2.3 The AI bar** | Centred `--t1`: `What hiring teams ask for next`. Simple two-row tabular contrast in JetBrains Mono: `Entry postings mentioning AI: 4.8%` vs. `Senior postings mentioning AI: 31.2%`. Below: top 5 recurring skills and AI workflows extracted offline from the 50 freshest Entry + Mid `raw.description` postings in their direction. User checks 1 to 2 they want to prove. | Black CTA: **Build my game plan**. Coral state: step 3 disc + checked skill outline. | If user checks nothing, keep button live and auto-select the #1 recurring workflow with an inline note (`We picked the top workflow for this direction. Change it anytime.`). |
| **2.4 Your game plan (Reveal)** | Clean white plan divided by **36px category breaks** (never a wall of identical cards): (1) **Your direction** (e.g., `Forward deployed roles, funded teams in Austin + Remote`), (2) **Your first 5 Fresh-48 roles** (direct ATS links, `days_live <= 7`), (3) **Your interview project** (links straight into Flow 3), (4) **Your dearCC Slack channel & mentor track**. Secondary ghost action: **Download private PDF** (explicitly NO share card). | Primary black CTA: **Start my weekend project**. Secondary black outline: **Join dearCC Slack**. Coral state: step 4 disc + single `Fresh 48h` dot. | Email capture for weekly Fresh-48 queue uses plain copy (`You're on the list. First brief lands Monday at 8:00 AM.`), never unearned warmth. |

**Exit metric:** Step 1-to-Step 4 completion rate (>=65%), private PDF downloads, and transition into Flow 3 (Build) or Flow 5 (Slack/Email).

---

### Flow 3: Live-JD-to-Interview-Build (Free AI Credits)

**Purpose:** Help new grads beat the "Raising the Bar" door (`barrier = Rising`) by turning live employer requirements into a concrete artifact they can walk through in an interview.
**Trigger:** Launched from Flow 2 (Game Plan), Flow 1 (Live Openings Drawer), or `dearcc.org` ("Build something you can show off in an interview").

| Step | Screen & focal point | Primary action (black) & coral state | Data & edge states |
|---|---|---|---|
| **3.1 Pick a project brief** | Centred `--t1`: `Build one thing you can walk through in an interview`. 3 selectable cards (`12px` radius, `1px` line; `2px` ink/coral state on selected) generated weekly from top live `job_serve` JD requirements for their track. Option titles carry the whole choice (no bloated descriptions): e.g., `Teardown a B2B Q3 campaign with attribution model` / `Automate a monthly variance reconciliation` / `Ship a 48-hour customer data integration`. | Black CTA: **Use this brief**. Coral state: open/selected brief card border only. | Shows exact receipts in `--t3` muted text: `Grounded in 50 fresh Marketing openings posted in the last 14 days.` |
| **3.2 Workspace & free credits** | Structured 1-page build sheet on white ground: (1) Scope (4 to 6 hours, realistic weekend), (2) Starter prompt & acceptance checklist tailored to Claude / GPT, (3) **4-minute interview walkthrough script** (Problem, Tradeoff, Live demo, What you would change next), (4) Free AI credits request/launch block (`paper` `#F1F1F1` surface). | Black CTA: **Launch with free dearCC credits** (or **Request free credits** if not yet approved). Coral state: 3px coral progress bar at top. | Unapproved member submits 2-field nonprofit eligibility check (school/grad year + track); button stays live, inline validation on missing fields. Even while awaiting credit approval, the full brief and interview script remain usable immediately with any free tier. |
| **3.3 Ship & get mentor eyes** | Confirmation screen (CC the chinchilla appears ONCE here). Single `paper` URL input (`placeholder: github.com/you/q3-teardown or loom.com/share/...`) to log what they built and share it straight into their track's dearCC Slack channel for mentor feedback. | Black CTA: **Post for mentor feedback in Slack**. Ghost button: **Save to my private PDF**. | Never forces public social posting; Slack channel is private to vetted dearCC peers and mentors. |

**Exit metric:** Brief starts, credit redemptions, and completed artifacts posted in dearCC Slack for mentor teardown.

---

### Flow 4: Campus & Internship Rescue (Zero-Auth Embed)

**Purpose:** Distribute dearCC free through universities, community colleges, and first-gen programs while directly fixing the 98.8% internship mapping blind spot.
**Surface:** Responsive `<iframe>` / `<script>` widget hosted at `/embed/campus?cip=11.0701&cbsa=14460&mode=internship` (and printable Monday advisor brief).
**Data sources:** `job_serve.campus_internships` (`role_kind = 'internship'` + `search_vector`) and `job_serve.serving_active` (`seniority IN ('No Prior Experience Required', 'Entry Level')`).

| Step | Screen & focal point | Primary action (black) & coral state | Edge & blind-spot states |
|---|---|---|---|
| **4.1 Zero-auth live board** | Clean `12px` white container, `1px` `#E2E2E2` hairline, header lockup `dear[CC] | live hiring` + school/major context (`Computer Science · Boston + Remote`). Two simple `6px` filter tabs: `Internships` and `New grad / No experience`, plus `Remote only` toggle. No signup wall, no modals. | Row action: `Apply directly` (`apply_url` in new tab). Coral state: active tab underline + `Fresh 48h` dot. | Uses `role_kind = internship` + `search_vector` so the 98.8% of internships missed by v2 SOC mapping appear cleanly. If a campus metro has <15 local internships (e.g., thin CBSA), auto-append `Remote internships` in a clearly separated section with a plain label. |
| **4.2 Quick role detail** | Clicking a row expands inline (no page jump away from campus site): exact posted age (`days_live`), `jobtype`, `company_size`, `education` requirement (`No degree required` badge when `requires_bachelors = false`), disclosed or RPP-anchored pay, and top 3 skills from `raw.description`. | Black CTA: **Apply on company site**. Ghost link: **Check this company's other roles**. | Always displays `Free tool by dearCC (New Work Foundation, 501(c)(3))` in `--t3` muted footer so students and advisors trust it immediately. |
| **4.3 Handoff to dearCC** | Below a **36px category break**: one compact offer block: `Want 5 fresh openings and a weekend interview project for this major?` | Single black CTA: **Build my game plan** (deep-links to Flow 2 with `cip` and `cbsa` pre-filled). | Zero popups or email gates blocking student access to direct ATS links. |

**Exit metric:** Active embedded campus/community-college pages, weekly student ATS clicks per embed, and embed-to-Game Plan conversion (>=12%).

---

### Flow 5: Weekly Fresh-48 & Community Tear-Down Loop (Retention)

**Purpose:** Replace daily doom-scrolling with a calm, repeatable weekly loop combining live Neon timing signals with dearCC mentors and Ask CC.
**Channels:** Resend Monday email brief + Wednesday dearCC Slack bot + 1-tap feedback links (zero login friction).
**Data sources:** `job_serve.daily_new`, `job_serve.company_metro_daily` (14-day surges, staffing filtered out), `job_serve.lifecycle`.

| Touchpoint | Content & focal point | Primary action (black) & coral state | Data & guardrail rules |
|---|---|---|---|
| **5.1 Monday Fresh-48 Email (Resend)** | Subject: `5 fresh Marketing openings in Chicago (posted under 48h)`. White email ground, Inter + JetBrains Mono, zero em-dashes, no newsletter pitch. Blocks separated by 36px: (1) 5 net-new direct-ATS roles (`days_live <= 2`, `ghost_risk = low`), (2) 1 local **Employer Surge** (`company_metro_daily`: +40% and >=10 roles in 14d, staffing stripped), (3) 1 **Ask CC** data-backed answer. | One black button per role (`Apply directly`) + one black footer button (`Tune my direction`). Coral state: `Fresh 48h` dot only. | Unsubscribe is 1-click (`BASE_URL`). If a member's metro/track had <3 net-new listings in 48h, widen to 7 days and remote, and state that plainly (`Quiet week in Denver. Showing 7-day and remote roles.`). |
| **5.2 Wednesday Slack Drop (dearCC Slack)** | Posted in track-specific mentor channels (`#marketing`, `#accounting`, `#software-eng`, `#forward-deployed`, `#sales-cs`, etc.): 3 local entry-cluster employers hiring >=3 distinct entry titles this week + 1 mentor prompt (`Drop a link to the project or campaign teardown you are bringing to interviews`). | Direct ATS links + Slack thread reply for mentor teardown (matching the Kate/Angelica interaction on `dearcc.org`). | Hard-excludes `staffing_agency` and `multi_site_repost` clusters so travel-healthcare or chain reposts never spam channels. |
| **5.3 One-Tap Queue Tuning & Ask CC** | 4 plain tap targets at the bottom of the email / Game Plan (same pattern as Field Report v3's feedback dock): `Too senior` · `Add another city` · `Show funded startups only` · `Ask CC a question`. | Instant confirmation (`Updated for next Monday.` / `Sent. We read these every week.`). | No long preference forms; every tap writes a lightweight direction adjustment or queues an Ask CC question for the weekly brief/video desk. |

**Exit metric:** 30-day active retention (>=45% Monday open rate), weekly ATS click-throughs per member, Slack mentor thread participation, and self-reported interviews/offers.

---

## 3. Flow-to-Pipeline Dependency Map

Ship flows in lockstep with `job-index-fix-pipeline-spec.md` phases so no UX flow exposes an unmitigated blind spot:

| UX Flow | Minimum `job_serve` phase required | Must-pass UX gate before public launch |
|---|---|---|
| **Flow 1: Major-to-Live-Doorway** | Phase A (Location) + Phase B (Serving) + Phase D (Dedupe/Caveats) | 11 broken cities + PR resolved; thin-sector banners live; `serving_active` p95 < 40 ms. |
| **Flow 2: Build My Game Plan** | Phase B (`lifecycle`, `daily_new`, promoted `raw` fields) | Search Diagnostic accurately detects `days_live > 60` and `company_size`; private PDF export works with zero share card; zero disabled buttons. |
| **Flow 3: Live-JD-to-Interview-Build** | Phase B + weekly offline `raw.description` skill extraction | All 4 dearCC spotlight tracks have fresh, JD-grounded weekend briefs + 4-minute interview scripts. |
| **Flow 4: Campus & Internship Rescue** | Phase A (Location) + Phase C (Internship normalization) | Internship mapping >= 50% (plus `role_kind = internship` fallback); zero-auth iframe renders cleanly on mobile at 375px width. |
| **Flow 5: Weekly Fresh-48 & Community Loop** | Phase B (`daily_new`) + Phase D (Staffing & multi-site dedupe) | Staffing/repost noise excluded from surges; email template passes dearCC brand lint (zero em-dashes, black CTA, `dearCC` in prose). |
