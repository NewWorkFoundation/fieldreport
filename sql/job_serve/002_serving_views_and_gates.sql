-- Active serving views and CI release-gate verification queries for job_serve

CREATE OR REPLACE VIEW job_serve.serving_active AS
SELECT l.*
FROM job_serve.listings l
JOIN job_serve.latest lat
  ON lat.slot = 'production'
 AND lat.run_id = l.run_id
 AND lat.mapping_version = l.mapping_version
WHERE l.is_canonical = true;

CREATE OR REPLACE VIEW job_serve.market_counts_active AS
SELECT mc.*
FROM job_serve.market_counts mc
JOIN job_serve.latest lat
  ON lat.slot = 'production'
 AND lat.run_id = mc.run_id
 AND lat.mapping_version = mc.mapping_version;

CREATE OR REPLACE VIEW job_serve.campus_internships_active AS
SELECT
  listing_id,
  company_name,
  title,
  role_kind,
  dearcc_track,
  field_report_soc,
  city,
  state_code,
  cbsa_code,
  remote_eligible,
  education_min,
  salary_annual_min,
  salary_annual_max,
  salary_anchor_min,
  salary_anchor_max,
  first_seen_at,
  days_open,
  ghost_risk,
  ai_tools_mentioned,
  apply_url,
  ats_direct
FROM job_serve.serving_active
WHERE (role_kind = 'internship' OR experience_level IN ('entry', 'intern', 'no_experience'))
  AND ghost_risk <> 'high';

-- Pre-promotion CI Gate check query (run before updating job_serve.latest)
-- Every check row returns pass = true before promoting a mapping-v3 run.
CREATE OR REPLACE VIEW job_serve.release_gate_checks AS
WITH active AS (
  SELECT * FROM job_serve.serving_active
),
agg AS (
  SELECT
    count(*)::float AS total,
    count(*) FILTER (WHERE field_report_soc <> 'UNRESOLVED')::float AS soc_mapped,
    count(*) FILTER (WHERE cbsa_code <> 'UNRESOLVED')::float AS cbsa_mapped,
    count(*) FILTER (WHERE role_kind = 'internship')::float AS intern_total,
    count(*) FILTER (WHERE role_kind = 'internship' AND field_report_soc <> 'UNRESOLVED')::float AS intern_mapped,
    count(*) FILTER (WHERE cbsa_code = '39580') AS raleigh_cary,
    count(*) FILTER (WHERE cbsa_code = '36540') AS omaha,
    count(*) FILTER (WHERE cbsa_code = '41980') AS san_juan_pr,
    count(*) FILTER (WHERE salary_annual_min IS NOT NULL AND (salary_annual_min < 15000 OR salary_annual_min > 1500000)) AS bad_salary_rows
  FROM active
)
SELECT 'soc_resolution_ge_75pct' AS gate,
       round((soc_mapped / NULLIF(total, 0) * 100)::numeric, 2) AS value,
       (soc_mapped / NULLIF(total, 0)) >= 0.75 AS pass
FROM agg
UNION ALL
SELECT 'cbsa_resolution_ge_94pct',
       round((cbsa_mapped / NULLIF(total, 0) * 100)::numeric, 2),
       (cbsa_mapped / NULLIF(total, 0)) >= 0.94
FROM agg
UNION ALL
SELECT 'internship_resolution_ge_70pct',
       round((intern_mapped / NULLIF(intern_total, 0) * 100)::numeric, 2),
       (intern_mapped / NULLIF(intern_total, 0)) >= 0.70
FROM agg
UNION ALL
SELECT 'raleigh_cary_nonzero', raleigh_cary::numeric, raleigh_cary > 0 FROM agg
UNION ALL
SELECT 'omaha_nonzero', omaha::numeric, omaha > 0 FROM agg
UNION ALL
SELECT 'san_juan_pr_nonzero', san_juan_pr::numeric, san_juan_pr > 0 FROM agg
UNION ALL
SELECT 'salary_sanity_zero_outliers', bad_salary_rows::numeric, bad_salary_rows = 0 FROM agg;
