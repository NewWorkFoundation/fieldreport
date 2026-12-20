# dearCC: Tailoring the Job Index for New Job Seekers in AI Uncertainty

Product, brand, and program alignment spec for [dearCC](https://www.dearcc.org/) (a free 501(c)(3) program of New Work Foundation).

This spec sits downstream of `job-index-fix-pipeline-spec.md` (`job_serve`) and defines how to turn 4.30M live US listings into calm, high-agency career tools for new grads, first-gen students, and community-college launchers facing an AI-shifted entry-level market.

Tagline: Own your future.

---

## 1. The reality new job seekers face right now

From `dearcc.org`, the core emotional and market truth is direct:

> "You did everything right, and then the job market moved. dearCC helps new grads land their first job. All free."

Live data from our Neon index (`job_index.records`, 5,000-row sample, Dec 2026) and Field Report's AOI layer (`public/data/ai-impact.json`) proves why new grads feel stuck and why dearCC's exact thesis works:

| Signal | Measured value | What it means for a new grad |
|---|---|---|
| Senior postings mentioning AI / ML / LLM / automation | **31.2%** (8.5% name applied tools like Claude, ChatGPT, Copilot, Cursor) | Employers are actively rebuilding senior workflows around AI. |
| Mid-level postings mentioning AI | **10.9%** (2.0% applied AI tools) | Expectations are moving down the ladder fast. |
| Entry-level postings mentioning AI | **4.8%** (0.7% applied AI tools) | Junior JDs lag reality by 12 to 24 months, creating a hidden bar in interviews. |
| No-Prior-Experience postings mentioning AI | **6.3%** (0.5% applied AI tools) | Showing real AI fluency in an interview breaks a seeker out of the pack immediately. |
| Postings older than 60 days | **38.2%** | Hundreds of applications disappear into stale or evergreen requisitions, driving burnout. |
| Entry / No-Experience share of live feed | **61.4%** | Entry hiring has not vanished; it is fragmented across less obvious employers and titles. |
| AOI "Door" state for dearCC's 4 spotlight tracks | **Rising barrier, Rising premium** ("Raising the Bar") | Fewer junior seats open, but the payoff once inside is growing. Proof of work beats credentials. |

That gap validates dearCC's headline stat ("Every job is an AI job: 71% of hiring managers would take AI skills over seniority"). New job seekers in AI uncertainty do not need another infinite job board or a fear-based "automation risk score." They need four things, in sequence:

1. **Clarity without panic:** Honest local numbers showing where the door is narrowing and which specific employers are still hiring juniors today.
2. **Protection from wasted effort:** Filtering out ghost jobs (>60 days old) and fake volume (travel-agency/multi-site reposts) so every application counts.
3. **A concrete bridge over the seniority wall:** Live role requirements translated into a small, interview-ready AI project they can build with dearCC's free AI credits.
4. **Human backing:** Peers and mentors in dearCC Slack reviewing their work so they are not fighting AI screening bots alone.

---

## 2. Aligning the data to dearCC's four product areas

Every feature powered by `job_serve` must live inside one of the four areas on `https://www.dearcc.org/` (plus Ask CC), rather than spawning disconnected side tools.

### Area 1: Field Report ("Target high-demand roles")

**dearCC promise:** Explore adjacent roles that are growing fast. Compare open jobs and salary trends by industry and region to improve your chances of landing a great job.

**How we tailor `job_serve` for AI uncertainty:**
- **The Door always resolves to live names:** Keep Field Report v3's four AOI Door states (`Harder to get in, better once you are`, `Open door, rising ceiling`, `Narrow door, flat ceiling`, `Open door, flat ceiling`). Never stop at a macro verdict. Every Door card links straight to live `job_serve.serving_active` entry-level openings in the user's metro (and remote).
- **Adjacent-role pivots powered by real openings:** Pair Field Report's `unobvious-paths.json` (adjacent entry doors by major) with live `openings_deduped` counts and 14-day velocity from `job_serve.market_counts`. When a traditional path has a rising barrier, show 2 to 3 adjacent doors that share the graduate's major and are actively hiring this week.
- **Custom AI-era role lenses beyond O*NET:** O*NET 2019 has no SOC for **Forward Deployed Engineering**, **AI Operations**, or **Growth / Marketing Ops**. Add a curated `dearcc_track` classification layer in `job_serve` (title + `search_vector` + `industry`) so emerging AI-economy roles are first-class citizens on Field Report.
- **Separate growth from churn, and fresh from stale:** Show BLS growth openings separately from replacement openings, and label every live listing with `days_live` from `job_serve.lifecycle` so seekers never confuse a 90-day ghost req with an open door.
- **Cross-state pay honesty:** In non-transparency states (where 58% to 66% of listings hide salary), show an RPP-adjusted employer anchor when the same employer discloses pay in CA, CO, NY, WA, or HI, with plain receipts.

### Area 2: Game Plan ("Create your custom action plan")

**dearCC promise:** A step-by-step review of your job search. Find and fix what is holding you back. Get hands-on with AI for your role so you can stand out and land more interviews.

**How we tailor `job_serve` for AI uncertainty:**
- **Search Diagnostic ("Why your applications are stalling"):** Let a member paste 3 to 5 jobs they recently applied to (or pick their track + metro). Game Plan checks `job_serve.lifecycle` and `market_counts` to flag concrete blockers:
  - Applying to stale postings (`ghost_risk = high`, >60 days live).
  - Applying only to 10,000+ employee portals (30.2% of feed, highest applicant competition) instead of 50 to 500 person funded companies (`company_size`, `funding_stage`, `funding_year`).
  - Targeting a shrinking entry door (`barrier = Rising` + low local `openings_deduped`) without an adjacent backup track.
- **Fresh-48 Action Queue:** Replace doom-scrolling with a focused weekly queue of 5 to 10 **Fresh-48** (`days_live <= 2` or `<= 7`, `ghost_risk = low`), direct-ATS (`apply_url`) openings matching the member's Game Plan, prioritizing Entry Level, No Prior Experience Required, and rescued Internships (`role_kind = internship`).
- **Role-Specific AI Skill Gap Check:** Because Senior roles mention AI 6.5x more often than Entry roles, Game Plan extracts the top 5 recurring AI workflows and tools from `raw->>'description'` across **Entry + Mid-level** postings in the member's exact track, showing them the skills hiring managers reward even before HR updates the junior job description.
- **Personal Job-Agent MCP (Optional power path):** Offer a free, read-only dearCC MCP connection (`https://fieldreport.dearcc.org/mcp`) inside Game Plan so members using Claude or ChatGPT can match their resume against fresh, verified, ATS-direct dearCC openings without hallucinated links.

### Area 3: Build / Free AI Credits ("Build something you can show off in an interview")

**dearCC promise:** Use free credits to build with Claude and GPT. Bring your project to an interview and walk the hiring team through what you made.

**How we tailor `job_serve` for AI uncertainty:**
- **Live-JD-to-Portfolio-Brief Generator:** Whenever a member picks a target track (or a specific live listing from `job_serve`), generate a scoped **weekend project brief** grounded in what the 50 freshest real postings in that track + metro actually ask candidates to do.
  - *Marketing track:* "Build an AI-assisted campaign teardown and attribution dashboard for a mid-market B2B brand" (mirroring Kate's Q3 campaign teardown shown on `dearcc.org`).
  - *Accounting track:* "Build an automated variance-reconciliation workflow that flags journal anomalies and explains audit trails in plain English."
  - *Software Engineering track:* "Ship a small full-stack tool with evals, latency telemetry, and a written architecture decision log."
  - *Forward Deployed Engineering track:* "Take a messy real-world dataset, integrate it into a customer-facing workflow in 48 hours, and record a 3-minute customer walkthrough."
- **Direct handoff to free AI credits:** Each brief ends with a single black primary button: **Start this build with free dearCC credits**, plus a 3-bullet "How to walk a hiring manager through this in 4 minutes" script.

### Area 4: Your Community & Ask CC ("Get support from mentors and peers" + weekly brief)

**dearCC promise:** Ask a question in dearCC's Slack and get an answer from a mentor who works in your field. Compare notes with peers across the country. Weekly Ask CC answers in the brief and videos.

**How we tailor `job_serve` for AI uncertainty:**
- **Mentor-Aligned Slack Channels & Weekly Surge Drops:** Run a lightweight weekly digest bot in dearCC Slack organized by track and metro, posting:
  - 3 employers that just ramped up entry-level hiring (`company_metro_daily` surge, staffing agencies filtered out).
  - 3 fresh internships or new-grad roles under 48 hours old.
  - 1 prompt for peer/mentor feedback (e.g., "Post the project you are bringing to interviews this week").
- **Ask CC Data Desk:** Every week, pull 1 live receipt from `job_serve` to anchor the 3 weekly **Ask CC** questions (e.g., "Are entry-level marketing jobs actually gone in Chicago, or did the titles change?" answered with exact mapped + `search_vector` counts and pay ranges).
- **Campus & First-Gen Distribution (B2B2C):** Give advisory-board schools, community colleges (like College of San Mateo, SF State, Michigan, Michigan State, UNR represented on `dearcc.org`), and first-gen career centers a free, zero-auth embeddable Field Report widget with the **Internship Rescue** feed (recovering the 98.8% of internships missed by v2 SOC mapping).

---

## 3. Aligning coverage to dearCC's tracks and mentor roster

`dearcc.org` spotlights **4 core AI-transition tracks** on the homepage and features **16 named mentors** across 11 functions. Here is how our live Neon index (`20261217A`) covers each area, and what custom query lens or caveat each needs:

| dearCC Track / Mentor Area | Homepage / Mentor anchor | Primary SOCs + Custom Lens | Live Mapped Count (`20261217A`) | AOI Door State | Tailoring & Blind-Spot Rule |
|---|---|---|---|---|---|
| **Marketing** | Homepage spotlight | `13-1161` (Market Research / Marketing Specialists), `11-2021` (Marketing Mgrs), `27-3031` (PR) + `search_vector` for Growth/Lifecycle/Content Ops | 9,344 mapped (3,062 entry specialist; 339 remote) | `13-1161`: Rising barrier, Rising premium | 83.8% of Media/Comms title keys are unmapped in v2; must pair SOC with `search_vector` and surface portfolio campaign teardowns. |
| **Accounting** | Homepage spotlight + Michael Matlock (CAO, Benchling), Angelica Tsakiridis (Int'l Tax, EY), Pete Godbole (CFO, Smartsheet) | `13-2011` (Accountants & Auditors), `13-2082` (Tax Preparers), `43-3031` (Bookkeeping Clerks) | 11,071 mapped (5,241 Accountants; 3,244 Tax; 2,586 Clerks) | `13-2011`: Raising the Bar; `43-3031`: Open door, flat ceiling | Explicitly contrast `13-2011` (rising ceiling, CPA/AI-audit fluency) against `43-3031` (flat ceiling, plan the next move early). |
| **Software Engineering** | Homepage spotlight + Himanshu Baweja (Meta), Will Sentance (Codesmith) | `15-1252` (Software Developers), `15-1253` (QA), `15-1254` (Web Dev), `15-2051` (Data Sci), `15-1211` (Systems Analysts) | 26,129 mapped (21,699 SWE; 1,861 remote) | All Rising barrier, Rising premium | 76.9% of IT keys unmapped; `15-1244` SysAdmin/DevOps almost invisible (79 mapped). Spotlight 50 to 500 person funded startups (`funding_stage`, `company_size`) where new grads get interviews. |
| **Forward Deployed Engineering** | Homepage spotlight | **No O*NET SOC exists.** Proxy SOCs `41-9031` (Sales Engineers, 30.1% remote, $90.7K entry) + `15-1299` (Computer Occs All Other) + custom title lens (`forward deployed`, `solutions engineer`, `implementation engineer`, `deployment strategist`, `technical solutions`) | 5,262 proxy mapped (+ custom text lens) | Rising barrier, Rising premium | Must ship a dedicated `dearcc_track = 'forward_deployed'` rule in `job_serve`. Strongest bridge for CS, data, and technical-adjacent grads who communicate well. |
| **Customer Success & Enterprise Sales** | Nick Mehta (CS), Josh Rosenstrauch (Salesforce), Karen Chen (NVIDIA) | `41-3091`, `41-4011`, `41-4012`, `41-9031` + title lens (`customer success`, `sdr`, `bdr`, `solutions consultant`, `account executive`) | High feed presence (`41` Sales = 77,232 mapped, 6.6% remote) | Mixed; strong entry volume | Great adjacent door for humanities, business, and communications majors. Separate B2B SaaS CS/Sales from hourly retail store sales (`41-2031`). |
| **Product & Founders / GTM** | April Underwood (ex-CPO Slack), Katie Stanton, Tiffany Zhong, Abby Chao | `13-1082` (PM Specialists), `11-2021` + title lens (`associate product manager`, `product operations`, `chief of staff`, `founding`) | `13-1082` severely under-mapped (only 217 mapped for 1.01M employed!) | Rising barrier, Rising premium | Critical mapper blind spot: "Product Manager" and "Associate PM" mostly sit in `UNRESOLVED`. Must query via `search_vector` + `startup_listings`. |
| **People / HR & Operations** | Colleen McCreary (CPO, Confluent / Credit Karma) | `13-1071` (HR Specialists), `13-1111` (Management Analysts), `13-1199` (Business Ops) | Moderate; `13-1199` under-mapped (541 mapped for 1.13M employed) | Rising barrier, Rising premium | Use `search_vector` + `industry` fallback; highlight People Ops and Recruiting Coordinator as high-signal adjacent entry doors. |
| **Sustainability & Climate** | Jessica Hyman (CSO, Atlassian) | `19-2041` (Env Scientists), `13-1199` + title lens (`sustainability`, `esg`, `climate`, `energy analyst`, `clean energy`) | Thin in `19` (0.71x rep; 6,520 mapped total) | Mixed | Surface `organization_type = non-profit` (16.6% of feed) and `industry = Utilities` (2.1% of feed, 73% pay disclosed) alongside corporate ESG roles. |
| **Legal & Compliance** | Julien Capers (General Counsel) | `23-1011`, `23-2011` (Paralegals), `13-1041` (Compliance Officers) | `23` Legal is 0.64x rep (5,207 mapped); small law firms absent | Mixed | Show explicit coverage note: corporate in-house legal, compliance, and paralegal roles appear; boutique law firms rarely use scraped ATS portals. |
| **K-12 Education** | Dr. Fran Biselle (School Principal) | `25-2021`, `25-2022`, `25-2031`, `25-3031` | **Severe blind spot:** `25` Education is **0.20x** rep (Elementary Teachers = 147 listings for 1.39M employed!) | N/A (feed gap) | **Mandatory honesty guardrail:** Never imply schools are not hiring. Display a plain banner linking out to state/district public school boards (Applitrack, Frontline, SchoolSpring) alongside whatever private/charter/edtech roles appear in `job_serve`. |

---

## 4. Reprioritizing the 10 distribution ideas for dearCC

Not all 10 ideas from the general audit fit a free, mentor-backed nonprofit equally well. Here is the dearCC-aligned priority order:

| Priority | Capability | dearCC Home Area | Why it fits dearCC first |
|---|---|---|---|
| **Tier 1 (Ship now)** | **1. Field Report Live Doorway + AI-Era Track Lenses** | Field Report | Turns Field Report's existing SEO traffic into verified, local entry-level actions and covers Forward Deployed Engineering directly. |
| **Tier 1 (Ship now)** | **2. Fresh-48 Ghost-Job Firewall & Weekly Queue** | Game Plan | Directly solves the #1 complaint on `dearcc.org` ("hundreds of applications and AI bot interviews later, it is demoralizing"). |
| **Tier 1 (Ship now)** | **3. Live-JD-to-Build Brief Generator** | Build / AI Credits | Connects live employer demands directly to dearCC's unique differentiator: free Claude/GPT credits to build an interview portfolio project. |
| **Tier 1 (Ship now)** | **4. Campus Embed + Internship Rescue** | Field Report + Partnerships | Rescues the 98.8% of internships missed by v2 SOC mapping and distributes dearCC free through universities, community colleges, and first-gen programs. |
| **Tier 2 (Next)** | **5. Recently-Funded Startup Radar (50 to 500 emp)** | Field Report + Game Plan | Pulls new grads out of 10,000+ employee ATS black holes into fast-moving funded teams that actually value AI builders. |
| **Tier 2 (Next)** | **6. dearCC Slack Weekly Surge & Hidden-Door Bot** | Your Community | Keeps Slack channels alive with mentor-ready local hiring signals and fuels the weekly Ask CC desk. |
| **Tier 2 (Next)** | **7. Cross-State Pay Decoder** | Field Report | Gives grads in TX, FL, GA, NC, and the Midwest real employer salary bands without paywalls. |
| **Tier 3 (Later)** | **8. Personal Job-Agent MCP Server** | Game Plan (Advanced) | High leverage for AI-native grads already running Claude/ChatGPT/Cursor; low maintenance once `job_serve.serving_active` exists. |
| **Tier 3 (Later)** | **9. Real-Pay Relocation Atlas** | Field Report (`/v4/atlas`) | Ship only after Phase A of the pipeline fixes the 11 broken metros (Raleigh, Durham, Omaha, Lincoln, OKC, Des Moines, etc.) and Puerto Rico. |
| **Tier 3 (Later)** | **10. No-Degree SMS Doorway & Browser Copilot** | Outreach / Extension | Valuable for community-college expansion once core web + Slack + campus loops are proven. |

---

## 5. Brand, voice, and design-system alignment (`dearcc-brand-rules.md` + `DESIGN.md`)

Every screen, email, Slack bot message, embed widget, and MCP response built from `job_serve` must obey dearCC's August 2026 design system and voice rules without exception.

### 5.1 Naming and voice rules

1. **Always write `dearCC` in running text.** Lowercase `d`, uppercase `CC`, no space. Square brackets (`dear[CC]`) belong in the logo lockup only, never in body copy, emails, Slack bot text, alt text, or footers.
2. **Zero em-dashes anywhere in user-facing copy.** Use periods, commas, colons, or parentheses instead. Em-dashes read as AI-generated and violate dearCC brand rules.
3. **Never use the words "risk" or "safe" about AI and careers.** Never say "good" or "bad." Describe mechanics plainly (e.g., "Fewer employers are opening junior roles here. These 14 still are.").
4. **Never render a 2x2 quadrant chart.** It reads as a horoscope, not a game plan.
5. **Sentence case everywhere.** Never use all-lowercase display headlines; the audience is navigating a stressful job search and deserves respect and clarity.
6. **Mascot:** If illustrated or referenced in alt text or Ask CC copy, CC is a **chinchilla**, never a cat.
7. **Free nonprofit clarity:** Keep "Free program of New Work Foundation, a 501(c)(3) nonprofit" visible in footers and embeds so students immediately know dearCC is not selling their resume or running a recruiting scam.

### 5.2 Visual design system (hard rules)

| Rule | Exact specification | What is forbidden |
|---|---|---|
| **Palette** | Two colors only: Coral `#FF5A3D` and Ink `#000000`, on White `#FFFFFF`, Paper `#F1F1F1` (fillable surfaces only), Page `#EDEDED`, Muted `#5C5C5C`, Line `#E2E2E2`. | Gradients, `#17111F`, terracotta `#C65A46`, cream, lime, violet, magenta, or multi-color green/blue/pink chart palettes. |
| **Buttons vs. state** | **All primary actions are black (`#000000`) with white labels.** Coral marks state only (current step, open module, live "Fresh 48h" dot, active tab, desktop hover). Max 1 to 2 coral moments per screen. | Coral buttons (fails WCAG 1.4.11 at 2.74:1 on `#F1F1F1`), coral small text on white/paper (3.10:1 fails WCAG AA), hover-only signals. |
| **Typography** | **Inter** only across dearCC surfaces; **JetBrains Mono** for figures, SOC codes, salary bands, and tabular columns on Field Report. Three product sizes only: `--t1` 27px/700, `--t2` 14px, `--t3` 11.5px. Centred screen headings. | Playfair Display (New Work Foundation site only), serifs, italics, weight 900 outside the wordmark, fourth font sizes. |
| **Shape & borders** | Cards `12px`, controls `8px`, chips/badges `6px`, circular dots/avatars `999px`. Borders: `1px` hairline or `2px` emphasis. | Pill-shaped buttons/chips, drop shadows, offset shadows, colored accent rails on callout cards. |
| **Controls** | Never disable a button. Keep primary actions live and show inline validation errors in ink if an input is missing. | Greyed-out disabled submit buttons. |
| **Grounds & spacing** | Product screens are always White (`#FFFFFF`). Use `10px` list gaps, `18-22px` paragraph gaps, and `36px` category breaks between distinct offers (e.g., separating Field Report live jobs from the dearCC Slack / AI Credits offer). | Rotating colored grounds inside product flows. |

### 5.3 Copy examples (before vs. dearCC-aligned)

| Context | Generic AI-tool copy (do not ship) | dearCC-aligned copy (shippable) |
|---|---|---|
| **AI Door headline** | "High AI automation risk: 68% exposure score" | "Harder to get in, better once you are. Fewer employers are opening junior roles here. These 18 in Chicago still are." |
| **Ghost-job filter** | "AI-powered Ghost Job Detector™" | "Posted in the last 48 hours. We hid 42 older listings that have been sitting open for 60+ days." |
| **Build brief CTA** | "Leverage GenAI to upskill your resume!" | "Most junior job descriptions do not list AI tools yet, but 31% of senior roles do. Build a weekend project to show in your interview using free dearCC credits." |
| **Coverage honesty (Raleigh / Education)** | *(Shows "0 jobs found" with no explanation)* | "Our live feed misses most public school district boards and some multi-county cities. Check your state school portal alongside these roles, and open Receipts to see what this list covers." |

---

## 6. Guardrails for anxious new job seekers (blind-spot ethics)

When a 22-year-old graduate is already demoralized, a silent pipeline blind spot reads as personal rejection ("nobody wants my major in my city"). Every dearCC surface backed by `job_serve` must enforce five honesty rules:

1. **Block metro launches on Phase A location fixes:** Do not display city-by-city hiring counts for Raleigh, Durham, Cary, Oklahoma City, Omaha, Lincoln, Des Moines, Huntsville, Rochester, Corpus Christi, Mountain View, or Puerto Rico until `job-index-fix-pipeline-spec.md` Phase A promotes.
2. **Never let SOC mapping hide internships:** Every campus widget, Game Plan queue, and Field Report entry-level drawer must include `role_kind = 'internship'` and `search_vector` fallback matches, never `field_report_soc` alone.
3. **Label thin sectors plainly with an exit ramp:** For any SOC major group with Representation Index < 0.50x (Education 0.20x, Construction 0.25x, Production 0.28x, Transportation 0.38x, Office/Admin 0.42x, Food Prep 0.47x) and Government (3.8% of feed), render a plain `1px` bordered coverage note with direct links to where those jobs actually live (USAJOBS, GovernmentJobs, district school boards, local trade halls).
4. **Never default-filter by disclosed salary:** In LA (34.4%), OK (35.4%), MS (36.4%), AR (36.8%), AL (38.2%), GA (41.8%), and TX (42.1%), a default salary filter erases most local jobs. Always show undisclosed roles with a muted label ("Pay not listed") or an RPP-adjusted employer anchor when available.
5. **Keep Receipts one tap away:** Preserve Field Report's page-level **Receipts** toggle (`JetBrains Mono`) citing exact snapshot date (`20261217A`), BLS vintage, AOI methodology version, and whether counts are deduped `openings_deduped` vs. raw rows. Straight talk builds trust.

---

## 7. Implementation checklist (brand + data handoff)

1. **Pipeline hook (`job_serve`):** Add `dearcc_track text[]` (covering `marketing`, `accounting`, `software_engineering`, `forward_deployed`, `customer_success`, `sales`, `product`, `people_ops`, `sustainability`, `legal`, `education`) and `ai_tool_mentions text[]` (extracted offline from `raw->>'description'`) to `job_serve.listings`.
2. **Field Report integration:** Wire `openings_deduped`, `Fresh-48` count, and the `Serving Entry Roles` drawer into `/results/:cip/:zip` using strict `DESIGN.md` tokens (`#000000` primary CTA, `#FF5A3D` live state dot only, Inter + JetBrains Mono, 12px/8px/6px radii).
3. **Game Plan + AI Credits bridge:** Ship the 4 spotlight-track weekend build briefs fed by weekly top-skill extraction from `job_serve` descriptions, routing directly into dearCC's free AI credits flow.
4. **Community loop:** Launch the weekly dearCC Slack surge drop in the 4 spotlight channels first, with a 1-click "Submit to Ask CC" prompt for weird interview stories or market questions.
5. **Copy & brand CI check:** Add a lightweight lint check on user-facing strings rejecting em-dashes (`—`), bracketed `dear[CC]` in prose, "automation risk", "AI-safe", coral filled buttons, and disabled button attributes.
