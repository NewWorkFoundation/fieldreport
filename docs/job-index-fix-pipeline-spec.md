# Job Index Coverage Pipeline

Build spec. Target: Neon project `field-report-ingestion` (`morning-unit-00734229`), mapping vintage `mapping-v2-8fe3ca7d2412`, latest completed run `20261217A`.

This pipeline repairs the coverage, freshness, and serving failures that keep 4.30M live US listings from reaching job seekers. It sits after archive ingest and before Field Report, alert, MCP, and campus products read the index.

---

## 0. Decisions already made

These were open. They are now closed. Do not re-litigate them in code review.

| Question | Decision |
|---|---|
| Do we mutate `job_index.listings` in place? | No. `mapping-v2` stays the immutable production mapping. This pipeline writes `mapping-v3` caches, then rebuilds listing mappings into a parallel serving schema. Cut over `job_index.latest` only after CI gates pass. |
| Do we wait for ZIP codes from the source? | No. `records.postal_code` and `raw.postalcode` are empty on the current feed. Location recovery uses Census place preference, CBSA consensus, and a reviewed principal-city table. |
| What happens when a city name hits a place and a township? | Prefer the incorporated Census place (`place:*`) over county subdivisions (`subdivision:*`). This alone resolves Omaha, NE. |
| What happens when a principal city spans two CBSAs? | Assign the CBSA whose principal city the listing names, from `location_overrides`. Example: Raleigh NC → `39580`, Durham NC → `20500`. Do not leave it `ambiguous`. |
| Do we keep `UNRESOLVED` SOC rows out of seeker products? | No. Unmapped rows stay in the index with `occupation_status` intact and become searchable by `search_vector`, industry, and internship flags. Mapped SOC is an enhancement, not a visibility gate. |
| Do we replace O*NET alias matching? | No. Keep the current deterministic methods. Add internship/new-grad normalization, industry-conditioned disambiguation, and a reviewed embedding/LLM fallback for the highest-volume unmapped keys. |
| Do we count every healthcare clinic posting as a distinct opening? | No. `market_counts` gains a deduped `openings` metric. Raw `records` stay as observed. Travel/multi-site inflation is labeled, not deleted. |
| Can product queries read `job_index.records` at request time? | Only by `content_hash` for a single detail page. Search, alerts, MCP, embeds, and `market_counts` read serving tables that exclude `raw.description`. |
| Who owns coverage caveats? | This pipeline. Every serving row carries `coverage_flags`. Product surfaces render those flags. They do not invent sector or metro confidence locally. |

---

## 1. What the live index changed

Read this before writing the mapper. It is not what a naive “join listings to BLS” design assumed.

Snapshot `20261217A` completed 2026-12-18 07:27 UTC with **4,301,330** source records. `job_index.records` holds **~75.9M** cumulative content-hashed rows and **345 GB**, almost entirely `raw.description`. Random primary-key lookups against that heap time out.

`market_counts` for the latest run:

| Fact | Value |
|---|---|
| Active listings | 4,301,330 |
| `field_report_soc = UNRESOLVED` | 3,320,587 (77.2%) |
| Mapped listings | 980,743 (22.8%) |
| Distinct mapped SOCs | 792 (+ `UNRESOLVED`) |
| `cbsa_code = UNRESOLVED` | 539,770 (12.6%) |
| Distinct CBSAs including `UNRESOLVED` | 923 |
| Remote-eligible listings | 99,064 (2.3%), of which 80,850 (81.6%) are SOC-unresolved |

`job_mapping.occupation_cache` for `mapping-v2` contains **2,176,700** title keys. **1,748,129 (80.3%)** are `unmapped` with method `none`. **116,904** are `ambiguous`. **2,168,444** keys are still `review_status = unreviewed`. Unique-key loss is worse than listing loss because high-volume clinical titles map and long-tail titles do not.

`job_mapping.location_cache` contains **39,454** `(city, state)` keys. Methods are only `census_name_county_consensus` or `none`. Status counts: metropolitan 13,571; unmapped 13,110; outside_cbsa 6,176; micropolitan 4,807; ambiguous 1,790. Of the 1,790 ambiguous keys, **607 already have exactly one CBSA candidate**. Omaha, NE is one of them (`cbsa_candidates = ["36540"]`) and is still `ambiguous` because the city place and two townships disagree on geography identity.

`postal_code` cannot rescue this. In a 3,000-row `records` scan, `raw.city` and `raw.state` are 100% populated and both `postal_code` and `raw.postalcode` are 0%.

Puerto Rico is absent from the geography adapter. All 105 PR place keys, including San Juan, are `method = none`, `status = unmapped`, with empty `place_ids`.

Healthcare (`29` + `31`) is 43.5% of mapped listings and 10.7% of BLS employment. Education is 0.20x employment share. Internship title keys map at 1.2%. Company size is 60.3% firms with 1,000+ employees and 7.0% firms under 50. Government `organization_type` is 3.8% of a 50K sample.

Latest run `last_error_code` is `57014` (statement timeout) even though status is `complete`. Serving cannot assume the current heap is queryable.

---

## 2. Goals and non-goals

### 2.1 Goals

1. Raise seeker-visible metro coverage for the broken principal cities and Puerto Rico to the same standard as Indianapolis and Honolulu.
2. Raise SOC mapping from 22.8% of listings to at least 65% without silently guessing.
3. Make internships, part-time, and no-degree roles first-class serving fields.
4. Publish a slim daily serving layer that answers product queries in under 40 ms p95.
5. Score freshness, repost clusters, and healthcare/staffing inflation so ghost jobs and fake surges are labeled.
6. Attach coverage caveats so thin sectors and thin metros are not rendered as “nobody is hiring.”

### 2.2 Non-goals

- Replacing HiringCafe as the upstream collector.
- Scraping USAJOBS, K-12 district boards, or union halls in v1. Those remain coverage caveats until a later feed.
- Neighborhood commute times. ZIP is absent; do not invent it.
- International or Canada listings. `country` is `US` on 100% of records.
- Mutating historical `mapping-v2` rows. Old runs remain reproducible.

---

## 3. Architecture

```
hiringcafe_archive.snapshots
        │
        ▼
[existing] job_index ingest  →  records / listings / market_counts   (mapping-v2)
        │
        ▼
mapping-v3 rebuild
  3.1 location resolver
  3.2 occupation resolver
  3.3 raw projector
        │
        ▼
listing remapper  →  job_serve.listings_v3
        │
        ├─► job_serve.lifecycle
        ├─► job_serve.daily_new
        ├─► job_serve.market_counts_v3
        ├─► job_serve.internships
        ├─► job_serve.serving_active
        └─► job_serve.coverage_report
        │
        ▼
CI gates  →  promote job_serve.latest
        │
        ▼
Field Report / alerts / MCP / campus embed
```

Runs stay daily. Mapping-v3 is versioned independently of the source snapshot, same as today: `{archive_id}:{mapping_version}`.

Keep the existing chunked archive contract: 87 chunks, sha256 per chunk, `expected_records` must match `source_records`.

---

## 4. Data model

Create schema `job_serve`. Do not add product columns to the 345 GB `records` heap.

### 4.1 Mapping version

```sql
CREATE TABLE job_mapping.versions_v3 (
  version            text PRIMARY KEY,
  parent_version     text NOT NULL,          -- mapping-v2-8fe3ca7d2412
  reference_manifest jsonb NOT NULL,
  created_at         timestamptz NOT NULL DEFAULT now()
);
```

`reference_manifest` records hashes for: geography adapter, PR/territory geography, principal-city overrides, city aliases, occupation rules, internship lexicon, industry disambiguation table, embedding model id, and review snapshot.

### 4.2 Location cache v3

Keep the v2 JSON shape and add resolution evidence.

```sql
CREATE TABLE job_mapping.location_cache_v3 (
  version     text NOT NULL,
  cache_key   text NOT NULL,          -- same hash as v2: city|state|country
  result      jsonb NOT NULL,
  PRIMARY KEY (version, cache_key)
);
```

`result` fields:

| Field | Notes |
|---|---|
| `input.city/state/country` | Unchanged |
| `status` | `metropolitan` \| `micropolitan` \| `outside_cbsa` \| `territory` \| `unmapped` \| `ambiguous` |
| `cbsa_code` | 5-char text, or null |
| `cbsa_name` | Census title |
| `method` | See §5 |
| `place_ids` | Census ids actually used |
| `county_fips` | Counties of the chosen geography |
| `cbsa_candidates` | All CBSAs considered |
| `confidence` | `high` \| `medium` \| `low` |
| `override_id` | Null unless a reviewed override fired |

`ambiguous` is allowed only when two or more CBSAs remain after §5 and no override exists. A unique CBSA among disagreeing place/township rows is `metropolitan` or `micropolitan` with `confidence = medium`.

### 4.3 Occupation cache v3

```sql
CREATE TABLE job_mapping.occupation_cache_v3 (
  version     text NOT NULL,
  cache_key   text NOT NULL,
  result      jsonb NOT NULL,
  PRIMARY KEY (version, cache_key)
);
```

Keep v2 fields (`soc`, `status`, `method`, `confidence`, `candidates`, `input.title/category/industry`) and add:

| Field | Notes |
|---|---|
| `normalized_title` | Internship/seniority-stripped title used for matching |
| `role_kind` | `job` \| `internship` \| `apprenticeship` \| `residency` \| `volunteer` |
| `soc_candidates` | Ranked SOC list |
| `product_soc` | SOC written to listings; null if unresolved |
| `review_status` | `unreviewed` \| `auto_accepted` \| `human_accepted` \| `human_rejected` |

`status` values: `exact` \| `candidate` \| `ambiguous` \| `unmapped`. Listing `field_report_soc` is `product_soc` or `UNRESOLVED`. Candidate mappings may ship when `confidence` is `high` or `candidate` and `review_status` is not `human_rejected`. Ambiguous keys ship `UNRESOLVED` plus `soc_candidates` for search fallback.

### 4.4 Reviewed overrides

```sql
CREATE TABLE job_mapping.location_overrides (
  override_id   text PRIMARY KEY,
  city_norm     text NOT NULL,
  state         text NOT NULL,
  cbsa_code     text NOT NULL,
  reason        text NOT NULL,
  reviewer      text NOT NULL,
  reviewed_at   timestamptz NOT NULL
);

CREATE TABLE job_mapping.occupation_overrides (
  override_id     text PRIMARY KEY,
  cache_key       text NOT NULL,
  product_soc     text,              -- null means force unresolved
  role_kind       text,
  reason          text NOT NULL,
  reviewer        text NOT NULL,
  reviewed_at     timestamptz NOT NULL
);
```

Overrides win over every automatic method. CI fails if an override city/state is missing from the location cache after a rebuild.

### 4.5 Serving tables

```sql
CREATE TABLE job_serve.runs (
  id                 text PRIMARY KEY,     -- {archive_id}:{mapping_v3}
  source_run_id      text NOT NULL,        -- existing job_index.runs.id
  mapping_version    text NOT NULL,
  status             text NOT NULL,        -- staging|complete|retired
  started_at         timestamptz NOT NULL,
  completed_at       timestamptz,
  report             jsonb
);

CREATE TABLE job_serve.listings (
  run_id                 text NOT NULL,
  content_hash           text NOT NULL,
  reference_number       text NOT NULL,
  title                  text NOT NULL,
  company                text,
  company_norm           text,
  city                   text,
  state                  text,
  cbsa_code              text NOT NULL,    -- never null; UNRESOLVED allowed
  location_status        text NOT NULL,
  location_confidence    text NOT NULL,
  field_report_soc       text NOT NULL,    -- never null; UNRESOLVED allowed
  occupation_status      text NOT NULL,
  occupation_confidence  text NOT NULL,
  role_kind              text NOT NULL,
  seniority              text,
  workplace_type         text,
  remote_eligible        boolean NOT NULL,
  jobtype                text,
  industry               text,
  organization_type      text,
  employer_type          text,
  company_size           int,
  funding_stage          text,
  funding_year           int,
  education_raw          text,
  requires_bachelors     boolean,
  experience_raw         text,
  salary_min             numeric,
  salary_max             numeric,
  salary_currency        text,
  salary_period          text,
  annual_min             numeric,
  annual_max             numeric,
  posted_at              timestamptz,
  apply_url              text NOT NULL,
  search_vector          tsvector NOT NULL,
  coverage_flags         text[] NOT NULL,
  PRIMARY KEY (run_id, content_hash)
);

CREATE INDEX ON job_serve.listings (run_id, field_report_soc, cbsa_code);
CREATE INDEX ON job_serve.listings (run_id, cbsa_code);
CREATE INDEX ON job_serve.listings USING gin (search_vector);
CREATE INDEX ON job_serve.listings (run_id, role_kind);
CREATE INDEX ON job_serve.listings (company_norm, state);

CREATE TABLE job_serve.lifecycle (
  content_hash        text PRIMARY KEY,
  first_seen_run      text NOT NULL,
  last_seen_run       text NOT NULL,
  first_seen_at       timestamptz NOT NULL,
  last_seen_at        timestamptz NOT NULL,
  days_live           int NOT NULL,
  runs_seen           int NOT NULL,
  repost_cluster_id   text,
  ghost_risk          text NOT NULL     -- low|medium|high
);

CREATE TABLE job_serve.daily_new (
  run_id        text NOT NULL,
  content_hash  text NOT NULL,
  PRIMARY KEY (run_id, content_hash)
);

CREATE TABLE job_serve.market_counts (
  run_id                     text NOT NULL,
  field_report_soc           text NOT NULL,
  cbsa_code                  text NOT NULL,
  remote_eligible            boolean NOT NULL,
  records                    int NOT NULL,
  openings_deduped           int NOT NULL,
  source_occurrences         int NOT NULL,
  ambiguous_source_records   int NOT NULL,
  internship_records         int NOT NULL,
  PRIMARY KEY (run_id, field_report_soc, cbsa_code, remote_eligible)
);

CREATE TABLE job_serve.latest (
  singleton  boolean PRIMARY KEY CHECK (singleton),
  run_id     text NOT NULL REFERENCES job_serve.runs(id)
);
```

`job_serve.serving_active` is a view: latest run’s `job_serve.listings` joined to `lifecycle`. Products query the view. They do not query `job_index.records` except for description fetch by hash.

### 4.6 Promoted raw fields

Project these during remap. Fill rates below are from the 3,000-row `records` scan on 2026-12-18.

| `raw` key | Fill | Serving column | Why |
|---|---|---|---|
| `description` | 100% | not stored on serving row | Detail fetch only |
| `jobtype` | 100% | `jobtype`, `role_kind` | Internships currently die in SOC mapping |
| `employer_type` | 100% | `employer_type` | Separate staffing/external postings |
| `experience` | 99.7% | `experience_raw` | Finer than 4-value seniority |
| `industry` | 98.3% | `industry` | Fallback facet when SOC is unresolved |
| `organization_type` | 98.3% | `organization_type` | Government/nonprofit caveats |
| `company_size` | 95.8% | `company_size` | Startup vs enterprise filters |
| `education` | 51.6% | `education_raw`, `requires_bachelors` | No-degree doorway |
| `funding_stage` | 46.2% | `funding_stage` | Startup radar |
| `funding_year` | 43.2% | `funding_year` | Startup radar |
| `postalcode` | 0% | none | Do not block on ZIP |

Salary annualization:

- `salary_currency` must be `USD` or null; drop CAD/EUR from `annual_*`.
- `hour` × 2080, `week` × 52, `month` × 12, `day` × 260, `year` unchanged.
- If `salary_min > 400` and `salary_period = hour`, treat as bad period and null `annual_*`.
- If `salary_max < salary_min`, swap.

---

## 5. Location resolver

Input: distinct `(city, state, country)` from the latest source snapshot, plus every existing v2 cache key.

Normalize: lowercase, strip punctuation, collapse whitespace, apply `city_alias` (`nyc` → `new york city`, `sf` → `san francisco`). Keep the existing `city_alias_sha256` table and extend it; do not fork a second alias list.

### 5.1 Territory adapter

Add Census geography for PR, GU, VI, AS, MP to the geography build. Puerto Rico municipios and zonas urbanas map through the official CBSA delineation. San Juan PR must resolve to `41980`. If a territory place has no CBSA, status is `territory` with a stable territory code, not `unmapped`.

Gate: 0 PR keys remain `method = none`.

### 5.2 Geography match order

For each normalized key:

1. Apply a `location_overrides` row if present. `method = reviewed_override`, `confidence = high`.
2. Match Census incorporated/census-designated places with the same name in that state.
3. If exactly one place matches, use that place’s counties and CBSA. Ignore same-name townships.
4. If no place matches, match county subdivisions.
5. If still nothing, `unmapped`.

This is the Omaha fix. v2 returned `place:3137000` plus two subdivisions and marked the row ambiguous even though `cbsa_candidates = ["36540"]`.

### 5.3 CBSA consensus

After the chosen geographies are known:

1. If every candidate county maps to the same CBSA, assign it.
2. If the listing city is a principal city of exactly one candidate CBSA, assign that CBSA. Seed `location_overrides` for the known broken principals:

| City | State | CBSA | Why v2 failed |
|---|---|---|---|
| Raleigh | NC | 39580 | Place spans Wake + Durham; candidates `20500`,`39580` |
| Durham | NC | 20500 | Place + Durham township; candidates `20500`,`39580` |
| Cary | NC | 39580 | Place + Wake subdivision; candidates `20500`,`39580` |
| Oklahoma City | OK | 36420 | Single place, counties in `36420` and `43060` |
| Corpus Christi | TX | 18580 | Single place, candidates `18580`,`28780` |
| Huntsville | AL | 26620 | Single place, candidates `19460`,`26620` |
| Des Moines | IA | 19780 | Place + many townships; 3 CBSA candidates |
| Lincoln | NE | 30700 | Place + townships; candidates `13100`,`30700` |
| Rochester | NY | 40380 | City vs other NY Rocheters / counties; `28740`,`40380` |
| Mountain View | CA | 41940 | Two place ids; candidates `41860`,`41940` |
| Omaha | NE | 36540 | One CBSA, still ambiguous under county-identity rule |

3. If one CBSA candidate remains, assign it even when place and township ids differ.
4. Otherwise `ambiguous`, keep `cbsa_candidates`, set `cbsa_code = UNRESOLVED`.

Do not geocode by guessing the largest nearby metro. A wrong CBSA is worse than `UNRESOLVED`.

### 5.4 Listing writeback

`job_serve.listings.cbsa_code` is the resolved CBSA, or `UNRESOLVED`. `location_status` copies cache status. Remote listings keep their worksite CBSA when known; `remote_eligible` stays independent.

Gate, measured on the first v3 remap of `20261217A`:

- Each city in the table above is `metropolitan` with the listed CBSA.
- San Juan PR is `metropolitan` / `41980`.
- Ambiguous key count falls by at least the 607 single-CBSA keys.
- `UNRESOLVED` CBSA listing share falls by at least 4 percentage points from 12.6%, or the run report explains the residual with counts by status.

---

## 6. Occupation resolver

Input: v2 cache keys plus any new titles in the latest snapshot. Matching uses `title`, `raw.category`, `raw.industry`, and `role_kind`. Description is used only in the fallback stage, never in the hot exact-match path.

### 6.1 Normalize

1. Lowercase, strip pay fragments (`+ 23/hr`), store numbers, req ids, and shift words.
2. Detect `role_kind`:
   - internship: `\bintern(ship)?\b` or `jobtype` contains `Internship`
   - apprenticeship / residency / volunteer similarly
3. Build `normalized_title` by removing intern tokens, season/year tokens (`summer 2027`), and trailing location tokens already present in city/state.
4. Keep the original title on the listing.

Internship gate: after normalization, internship listing SOC-map rate is at least 50% on the first v3 run, up from 1.2% of internship title keys.

### 6.2 Deterministic cascade

Run in order; stop at the first non-ambiguous hit:

1. `occupation_overrides`
2. Existing v2 methods, unchanged: `soc_canonical_title`, `bls_direct_title`, `onet_alias_exact`, `bls_direct_title_variant`, `onet_alias_title_variant`, `reference_title_phrase`
3. Same methods on `normalized_title`
4. Industry-conditioned disambiguation: if v2 returned multiple SOC candidates, keep the candidate whose SOC major is compatible with `raw.industry`. Example: `delivery driver` in `transportation and logistics` → `53-3033`, not farmworker codes.
5. Clinical/licensed exact phrases (`registered nurse`, `physical therapist`, `pharmacy technician`) stay high confidence.

Ambiguous after step 4 stays unresolved. Write `soc_candidates`.

### 6.3 Fallback for high-volume unmapped keys

Rank remaining `unmapped` keys by listing frequency in the latest run. Process the head until either mapped listing share ≥ 65% or 50,000 keys have been attempted.

Fallback method `embed_rerank_v1`:

- Embed `normalized_title + industry + category` against SOC canonical titles and O*NET alternate titles.
- Accept only if top-1 cosine ≥ threshold T and top-1 minus top-2 ≥ margin M.
- Thresholds live in the mapping manifest. Start conservative: prefer unresolved over a wrong SOC.
- Write `confidence = candidate`, `review_status = auto_accepted`.
- Sample 200 auto-accepted keys per run into a review queue. If precision on that sample is < 0.92, raise T/M and rebuild before promotion.

LLM labeling is allowed only as a reviewer aid that writes `occupation_overrides`. The daily pipeline does not call an LLM inline.

### 6.4 What mapping will not fix

Education 0.20x, construction 0.25x, production 0.28x, and government 3.8% are partly upstream feed gaps. The resolver still maps the titles that are present. `coverage_report` records representation index vs BLS employment by 2-digit SOC. Products must read those caveats. A later feed project can add public-sector sources; this pipeline does not pretend the current collector is complete.

---

## 7. Dedupe, freshness, and inflation

### 7.1 Lifecycle

After each successful v3 remap, upsert `job_serve.lifecycle` from the last 15 complete source runs.

`ghost_risk`:

- `high` if `days_live > 60` or `posted_at` older than 60 days
- `medium` if `days_live > 21` or the same `(company_norm, title_norm, city, state)` reappears under a new `content_hash` within 14 days
- else `low`

38.2% of a 3,000-row sample was older than 60 days, with `max(posted_at)` of 2026-11-22 on a 2026-12-17 snapshot. Alerts default to `ghost_risk = low` and `days_live <= 14`.

### 7.2 Repost clusters

Cluster listings that share `(company_norm, title_norm, city, state)` or `(company_norm, title_norm, cbsa_code)` within a run. `market_counts.openings_deduped` counts clusters, not raw rows.

Healthcare inflation rule: if `organization_type` is not `government` and the same company posts the same clinical title in ≥ 8 cities of one state in one run, mark `coverage_flags` with `multi_site_repost`. Keep the rows. Deduped openings count the cluster once per CBSA.

Staffing rule: `employer_type = External Position` or company name matching a reviewed staffing alias list sets `staffing_agency`. Surges exclude staffing rows by default.

### 7.3 Daily new

`job_serve.daily_new` is the set difference of latest vs previous complete v3 run on `content_hash`, restricted to `posted_at >= now() - interval '7 days'`. This is the alert source.

---

## 8. Serving build

Order, all inside one v3 run:

1. Resolve location cache for new keys; reuse unchanged keys.
2. Resolve occupation cache for new keys; reuse unchanged keys unless rules_sha256 changed.
3. Project `job_index.records` + remapped keys into `job_serve.listings` for this run. Stream by archive chunk. Do not `SELECT raw` for the whole heap in one statement.
4. Build `lifecycle`, `daily_new`, `market_counts`.
5. Write `coverage_report` JSON onto `job_serve.runs.report`.
6. Run CI gates.
7. On success, set `job_serve.latest` and mark the run `complete`. On failure, leave `latest` unchanged and set `status = staging` with `last_error_code`.

Statement timeout: chunk projection at 50,000 listings. The current `57014` on an otherwise complete source run is a release blocker for product reads, which is why products move to `job_serve`.

Indexes are created before the run is marked complete. `ANALYZE` serving tables at the end.

Retention: keep 15 complete serving runs, matching current `job_index` history. Drop older serving listings; keep `lifecycle`.

---

## 9. Coverage report

Every completed run writes:

```json
{
  "source_records": 4301330,
  "mapped_soc_share": 0.0,
  "unresolved_cbsa_share": 0.0,
  "internship_mapped_share": 0.0,
  "principal_city_failures": [],
  "soc_major_representation": [{"major": "25", "rep_index": 0.0}],
  "state_salary_disclosure": [{"state": "TX", "pct": 0.0}],
  "thin_cbsa_count": 0,
  "ghost_high_share": 0.0,
  "gates": {"passed": true, "failed": []}
}
```

`thin_cbsa_count` is CBSAs with fewer than 50 mapped SOCs. Latest v2 run: 368 of 922.

Pay disclosure stays a coverage flag, not a filter default. Latest state sample: HI 89.8% disclosed, LA 34.4%. Salary-required queries must return `salary_disclosure_pct` for the requested state.

---

## 10. CI gates

A run cannot promote unless all of these pass. Fail closed.

| Gate | Threshold |
|---|---|
| Source record count | Equals archive `expected_records` |
| Principal cities | All 11 overrides + San Juan resolve to the §5.3 CBSAs |
| PR unmapped keys | 0 |
| Single-CBSA ambiguous keys | 0 |
| Mapped SOC listing share | ≥ 0.65 after fallback, or ≥ 0.40 on the first deterministic-only cut with a written exception |
| Internship mapped share | ≥ 0.50 |
| Auto-accept precision sample | ≥ 0.92 |
| Serving projection rows | Equals source records |
| `market_counts.records` sum | Equals source records |
| `serving_active` p95 by `(soc, cbsa)` | < 40 ms on a warmed branch |
| Random `records` heap reads in product roles | 0, enforced by grants |
| `coverage_report.gates.failed` | empty |

Add a regression fixture of 50 titles and 30 locations, including every row in §5.3, `pharmacy technician part time evening`, `delivery driver + 23/hr`, `summer intern software engineer`, and `san juan / PR`. The fixture runs on every mapping version bump.

---

## 11. Product contract

Until this pipeline promotes, Field Report and any new seeker surface must not query `job_index.listings` by `field_report_soc` alone.

After promotion:

- Metro pages key on `job_serve.listings.cbsa_code`.
- Occupation pages key on `field_report_soc` **or** `search_vector` fallback for unresolved rows in the same industry/role_kind.
- Counts come from `openings_deduped`, with raw `records` available as a secondary figure.
- Every payload includes `coverage_flags` and the run’s sector/metro caveats.

Remote search uses `remote_eligible` plus text/industry filters. SOC-only remote search currently sees 18,214 mapped remote listings out of 99,064 remote rows.

---

## 12. Rollout

### Phase A — location, 2 days

Ship geography territories, place-over-township preference, single-CBSA consensus, and the principal-city override table. Rebuild location cache only. Remap CBSAs. This recovers Raleigh, Durham, Cary, OKC, Omaha, Lincoln, Des Moines, Huntsville, Rochester, Corpus Christi, Mountain View, and San Juan before occupation work starts.

### Phase B — serving layer, 3 days

Create `job_serve`, project promoted raw fields, lifecycle, daily_new, and grants. Point no product at it until gates pass. This unblocks latency even if SOC share is still low.

### Phase C — occupation, 1 week

Internship normalization, industry disambiguation, fallback on the head of the unmapped key list, review sample. Promote when §10 passes.

### Phase D — inflation and caveats, 3 days

Deduped openings, staffing flags, representation report, salary annualization. Then connect Field Report live counts.

Do not combine A–D into one mapping hash. Each phase gets its own `mapping_version` so a bad occupation fallback can roll back without losing the location fix.

---

## 13. Open operational notes

- Mapping-v2 already fixed Honolulu, Boise, Indianapolis, Nashville, Louisville, and Lexington. Keep those wins; add them to the fixture so they cannot regress.
- `hiringcafe.listings.occupation_soc` is unpopulated on the 500K staging table. Use `job_index` plus `job_mapping.*_cache` as the source of truth.
- Two source runs remain `staging` (`20261203A`, `20261208A`). Serving promotion keys off `status = complete` only.
- Compute: keep Neon pooled connections for product reads and a direct connection for the remap job. The remap is a long analytics session, not a Vercel request.

---

## 14. Done

The pipeline is done when a job seeker in Raleigh searching internships, a teacher comparing metros, and an MCP client asking for fresh remote roles all read `job_serve`, the §10 gates are green on two consecutive daily runs, and `job_index.latest` remains available as the v2 rollback target.
