-- job_serve + mapping-v3 schema and overrides for Neon (field-report-ingestion)
-- Safe to run repeatedly (IF NOT EXISTS / ON CONFLICT DO UPDATE).

CREATE SCHEMA IF NOT EXISTS job_mapping;
CREATE SCHEMA IF NOT EXISTS job_serve;

CREATE TABLE IF NOT EXISTS job_mapping.versions_v3 (
  version_id             text PRIMARY KEY,
  parent_version_id      text,
  location_ruleset_sha   text NOT NULL,
  occupation_ruleset_sha text NOT NULL,
  model_name             text,
  created_at             timestamptz NOT NULL DEFAULT now()
);

-- Curated overrides for broken principal cities and US territories (Phase 1)
CREATE TABLE IF NOT EXISTS job_mapping.location_overrides (
  location_key   text PRIMARY KEY,
  cbsa_code      text NOT NULL,
  cbsa_name      text NOT NULL,
  state_code     text NOT NULL,
  reason         text NOT NULL,
  updated_at     timestamptz NOT NULL DEFAULT now()
);

INSERT INTO job_mapping.location_overrides (location_key, cbsa_code, cbsa_name, state_code, reason)
VALUES
  ('raleigh|nc',        '39580', 'Raleigh-Cary, NC',                     'NC', 'Principal city matched township/county duplicate'),
  ('cary|nc',           '39580', 'Raleigh-Cary, NC',                     'NC', 'Principal city matched township/county duplicate'),
  ('durham|nc',         '20500', 'Durham-Chapel Hill, NC',               'NC', 'Principal city matched township/county duplicate'),
  ('oklahoma city|ok',  '36420', 'Oklahoma City, OK',                    'OK', 'Multi-county principal city'),
  ('omaha|ne',          '36540', 'Omaha-Council Bluffs, NE-IA',          'NE', 'Single-CBSA multi-row consensus'),
  ('lincoln|ne',        '30700', 'Lincoln, NE',                          'NE', 'Principal city matched township duplicate'),
  ('des moines|ia',     '19780', 'Des Moines-West Des Moines, IA',       'IA', 'Multi-county principal city'),
  ('huntsville|al',     '26620', 'Huntsville, AL',                       'AL', 'Multi-county principal city'),
  ('rochester|ny',      '40380', 'Rochester, NY',                        'NY', 'City vs town duplicate'),
  ('corpus christi|tx', '18580', 'Corpus Christi, TX',                   'TX', 'Multi-county principal city'),
  ('mountain view|ca',  '41940', 'San Jose-Sunnyvale-Santa Clara, CA',   'CA', 'Santa Clara County city vs CDP duplicate'),
  ('san juan|pr',       '41980', 'San Juan-Bayamon-Caguas, PR',          'PR', 'Puerto Rico territory adapter'),
  ('bayamon|pr',        '41980', 'San Juan-Bayamon-Caguas, PR',          'PR', 'Puerto Rico territory adapter'),
  ('carolina|pr',       '41980', 'San Juan-Bayamon-Caguas, PR',          'PR', 'Puerto Rico territory adapter'),
  ('guaynabo|pr',       '41980', 'San Juan-Bayamon-Caguas, PR',          'PR', 'Puerto Rico territory adapter'),
  ('caguas|pr',         '41980', 'San Juan-Bayamon-Caguas, PR',          'PR', 'Puerto Rico territory adapter'),
  ('ponce|pr',          '38660', 'Ponce, PR',                            'PR', 'Puerto Rico territory adapter'),
  ('mayaguez|pr',       '32420', 'Mayaguez, PR',                         'PR', 'Puerto Rico territory adapter'),
  ('aguadilla|pr',      '10380', 'Aguadilla, PR',                        'PR', 'Puerto Rico territory adapter')
ON CONFLICT (location_key) DO UPDATE SET
  cbsa_code  = EXCLUDED.cbsa_code,
  cbsa_name  = EXCLUDED.cbsa_name,
  state_code = EXCLUDED.state_code,
  reason     = EXCLUDED.reason,
  updated_at = now();

CREATE TABLE IF NOT EXISTS job_mapping.location_cache_v3 (
  location_key       text PRIMARY KEY,
  raw_city           text,
  raw_state          text,
  state_code         text,
  cbsa_code          text,
  cbsa_name          text,
  status             text NOT NULL CHECK (status IN ('mapped', 'ambiguous', 'unmapped', 'remote_only', 'override')),
  resolution_method  text NOT NULL,
  candidate_cbsas    jsonb,
  confidence         real NOT NULL DEFAULT 0,
  updated_at         timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS job_mapping.occupation_overrides (
  title_pattern   text PRIMARY KEY,
  role_kind       text NOT NULL DEFAULT 'job' CHECK (role_kind IN ('job', 'internship', 'apprenticeship', 'residency')),
  dearcc_track    text,
  field_report_soc text NOT NULL,
  reason          text NOT NULL,
  updated_at      timestamptz NOT NULL DEFAULT now()
);

INSERT INTO job_mapping.occupation_overrides (title_pattern, role_kind, dearcc_track, field_report_soc, reason)
VALUES
  ('forward deployed engineer',     'job',        'forward_deployed',     '15-1252', 'dearCC spotlight track'),
  ('forward deployed software',     'job',        'forward_deployed',     '15-1252', 'dearCC spotlight track'),
  ('solutions engineer',            'job',        'forward_deployed',     '15-1252', 'Adjacent customer-facing engineering'),
  ('ai implementation engineer',    'job',        'forward_deployed',     '15-1252', 'Adjacent customer-facing engineering'),
  ('technical solutions engineer',  'job',        'forward_deployed',     '15-1252', 'Adjacent customer-facing engineering'),
  ('software engineering intern',   'internship', 'software_engineering', '15-1252', 'Internship normalization'),
  ('accounting intern',             'internship', 'accounting',           '13-2011', 'Internship normalization'),
  ('audit intern',                  'internship', 'accounting',           '13-2011', 'Internship normalization'),
  ('tax intern',                    'internship', 'accounting',           '13-2011', 'Internship normalization'),
  ('marketing intern',              'internship', 'marketing',            '13-1161', 'Internship normalization'),
  ('growth marketing intern',       'internship', 'marketing',            '13-1161', 'Internship normalization')
ON CONFLICT (title_pattern) DO UPDATE SET
  role_kind        = EXCLUDED.role_kind,
  dearcc_track     = EXCLUDED.dearcc_track,
  field_report_soc = EXCLUDED.field_report_soc,
  reason           = EXCLUDED.reason,
  updated_at       = now();

CREATE TABLE IF NOT EXISTS job_mapping.occupation_cache_v3 (
  title_key          text PRIMARY KEY,
  clean_title        text NOT NULL,
  role_kind          text NOT NULL CHECK (role_kind IN ('job', 'internship', 'apprenticeship', 'residency')),
  dearcc_track       text,
  field_report_soc   text,
  onet_code          text,
  status             text NOT NULL CHECK (status IN ('mapped', 'unmapped', 'ambiguous', 'override')),
  resolution_method  text NOT NULL,
  confidence         real NOT NULL DEFAULT 0,
  updated_at         timestamptz NOT NULL DEFAULT now()
);

-- Slim serving schema (never joins 345 GB job_index.records on live reads)
CREATE TABLE IF NOT EXISTS job_serve.runs (
  run_id                text PRIMARY KEY,
  mapping_version       text NOT NULL,
  snapshot_date         date NOT NULL,
  status                text NOT NULL CHECK (status IN ('building', 'verified', 'promoted', 'failed')),
  total_listings        integer NOT NULL DEFAULT 0,
  unique_openings       integer NOT NULL DEFAULT 0,
  soc_resolved_pct      real NOT NULL DEFAULT 0,
  cbsa_resolved_pct     real NOT NULL DEFAULT 0,
  internship_resolved_pct real NOT NULL DEFAULT 0,
  created_at            timestamptz NOT NULL DEFAULT now(),
  promoted_at           timestamptz
);

CREATE TABLE IF NOT EXISTS job_serve.listings (
  run_id                 text NOT NULL,
  mapping_version        text NOT NULL,
  listing_id             text NOT NULL,
  content_hash           text NOT NULL,
  dedupe_group_id        text NOT NULL,
  is_canonical           boolean NOT NULL DEFAULT true,
  company_name           text NOT NULL,
  company_slug           text NOT NULL,
  company_size_band      text,
  employer_type          text,
  is_staffing_agency     boolean NOT NULL DEFAULT false,
  title                  text NOT NULL,
  role_kind              text NOT NULL DEFAULT 'job',
  dearcc_track           text,
  field_report_soc       text NOT NULL DEFAULT 'UNRESOLVED',
  soc_major              text NOT NULL DEFAULT '00',
  experience_level       text,
  education_min          text,
  state_code             text,
  city                   text,
  cbsa_code              text NOT NULL DEFAULT 'UNRESOLVED',
  remote_eligible        boolean NOT NULL DEFAULT false,
  remote_scope           text,
  salary_annual_min      integer,
  salary_annual_max      integer,
  salary_period_raw      text,
  salary_currency        text,
  salary_anchor_min      integer,
  salary_anchor_max      integer,
  salary_anchor_basis    text,
  date_posted            date,
  first_seen_at          timestamptz NOT NULL DEFAULT now(),
  last_seen_at           timestamptz NOT NULL DEFAULT now(),
  days_open              integer NOT NULL DEFAULT 0,
  ghost_risk             text NOT NULL DEFAULT 'low' CHECK (ghost_risk IN ('low', 'medium', 'high')),
  ai_mentioned           boolean NOT NULL DEFAULT false,
  ai_tools_mentioned     text[] NOT NULL DEFAULT '{}',
  ai_workflow_tags       text[] NOT NULL DEFAULT '{}',
  apply_url              text,
  ats_direct             boolean NOT NULL DEFAULT false,
  source_domain          text,
  PRIMARY KEY (run_id, mapping_version, listing_id)
);

CREATE INDEX IF NOT EXISTS idx_job_serve_listings_soc_cbsa
  ON job_serve.listings (run_id, mapping_version, field_report_soc, cbsa_code)
  WHERE is_canonical = true;

CREATE INDEX IF NOT EXISTS idx_job_serve_listings_track_fresh
  ON job_serve.listings (run_id, mapping_version, dearcc_track, first_seen_at DESC)
  WHERE is_canonical = true;

CREATE INDEX IF NOT EXISTS idx_job_serve_listings_internships
  ON job_serve.listings (run_id, mapping_version, role_kind, cbsa_code)
  WHERE is_canonical = true AND role_kind = 'internship';

CREATE TABLE IF NOT EXISTS job_serve.lifecycle (
  dedupe_group_id        text PRIMARY KEY,
  company_slug           text NOT NULL,
  title_key              text NOT NULL,
  cbsa_code              text NOT NULL,
  first_seen_at          timestamptz NOT NULL,
  last_seen_at           timestamptz NOT NULL,
  seen_run_count         integer NOT NULL DEFAULT 1,
  repost_count           integer NOT NULL DEFAULT 0,
  last_salary_min        integer,
  last_salary_max        integer
);

CREATE TABLE IF NOT EXISTS job_serve.daily_new (
  snapshot_date          date NOT NULL,
  dedupe_group_id        text NOT NULL,
  listing_id             text NOT NULL,
  field_report_soc       text NOT NULL,
  dearcc_track           text,
  cbsa_code              text NOT NULL,
  role_kind              text NOT NULL,
  first_seen_at          timestamptz NOT NULL,
  PRIMARY KEY (snapshot_date, dedupe_group_id)
);

CREATE TABLE IF NOT EXISTS job_serve.market_counts (
  run_id                 text NOT NULL,
  mapping_version        text NOT NULL,
  field_report_soc       text NOT NULL,
  cbsa_code              text NOT NULL,
  state_code             text NOT NULL DEFAULT 'US',
  total_listings         integer NOT NULL,
  unique_openings        integer NOT NULL,
  fresh_48h_openings     integer NOT NULL DEFAULT 0,
  fresh_7d_openings      integer NOT NULL DEFAULT 0,
  internship_openings    integer NOT NULL DEFAULT 0,
  entry_openings         integer NOT NULL DEFAULT 0,
  remote_openings        integer NOT NULL DEFAULT 0,
  salary_disclosed_count integer NOT NULL DEFAULT 0,
  median_salary_annual   integer,
  ai_entry_mention_pct   real,
  ai_senior_mention_pct  real,
  bls_rep_index          real,
  coverage_flags         text[] NOT NULL DEFAULT '{}',
  PRIMARY KEY (run_id, mapping_version, field_report_soc, cbsa_code)
);

CREATE TABLE IF NOT EXISTS job_serve.latest (
  slot                   text PRIMARY KEY DEFAULT 'production',
  run_id                 text NOT NULL,
  mapping_version        text NOT NULL,
  updated_at             timestamptz NOT NULL DEFAULT now()
);
