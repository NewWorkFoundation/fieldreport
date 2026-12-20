// Read-only job_serve query layer.
// Uses Neon HTTP SQL when JOB_INDEX_DATABASE_URL is configured; otherwise serves
// deterministic, honestly labeled snapshot_baseline responses from verified 20261217A data.

import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import {
  BASELINE_OPENINGS,
  EMPLOYER_SURGES,
  SNAPSHOT_AUDIT,
  classifyListingFreshness,
  detectDearccTrack,
  getSectorCoverageCaveat,
  isStaffingAgency,
} from './jobServeData.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PUBLIC_DATA = join(__dirname, '..', 'public', 'data')

let cachedCatalog = null

async function loadPublicCatalog() {
  if (cachedCatalog) return cachedCatalog
  try {
    const [occupationsRaw, aiRaw] = await Promise.all([
      readFile(join(PUBLIC_DATA, 'occupations.json'), 'utf8'),
      readFile(join(PUBLIC_DATA, 'ai-impact.json'), 'utf8'),
    ])
    const occupations = JSON.parse(occupationsRaw)
    const aiImpact = JSON.parse(aiRaw)
    cachedCatalog = {
      occBySoc: new Map(occupations.map((o) => [o.soc, o])),
      aiBySoc: new Map((aiImpact.occupations || aiImpact || []).map((o) => [o.soc, o])),
    }
  } catch {
    cachedCatalog = { occBySoc: new Map(), aiBySoc: new Map() }
  }
  return cachedCatalog
}

export function jobServeConfigured() {
  return Boolean(process.env.JOB_INDEX_DATABASE_URL?.trim())
}

/**
 * Execute a read-only parameterized SQL query against Neon's serverless HTTP SQL endpoint
 * without requiring native Postgres drivers in the Field Report bundle.
 */
async function neonHttpQuery(query, params = []) {
  const connStr = process.env.JOB_INDEX_DATABASE_URL?.trim()
  if (!connStr) return null
  const parsed = new URL(connStr)
  const endpoint = `https://${parsed.hostname}/sql`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4000)
  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Neon-Connection-String': connStr,
      },
      body: JSON.stringify({ query, params }),
      signal: controller.signal,
    })
    if (!resp.ok) throw new Error(`Neon HTTP ${resp.status}`)
    const data = await resp.json()
    return Array.isArray(data?.rows) ? data.rows : []
  } finally {
    clearTimeout(timer)
  }
}

function formatOpeningRow(row) {
  const freshness = classifyListingFreshness({
    daysOpen: row.daysOpen ?? row.days_open ?? 0,
    repostCount: row.repostCount ?? row.repost_count ?? 0,
  })
  return {
    id: String(row.id ?? row.listing_id),
    title: String(row.title || ''),
    company: String(row.company ?? row.company_name ?? ''),
    companySizeBand: row.companySizeBand ?? row.company_size_band ?? null,
    track: row.track ?? row.dearcc_track ?? detectDearccTrack({ title: row.title, soc: row.soc ?? row.field_report_soc }),
    roleKind: row.roleKind ?? row.role_kind ?? 'job',
    soc: String(row.soc ?? row.field_report_soc ?? 'UNRESOLVED'),
    city: row.city || null,
    state: row.state ?? row.state_code ?? null,
    cbsaCode: String(row.cbsaCode ?? row.cbsa_code ?? 'UNRESOLVED'),
    remote: Boolean(row.remote ?? row.remote_eligible),
    experienceLevel: row.experienceLevel ?? row.experience_level ?? 'entry',
    educationMin: row.educationMin ?? row.education_min ?? null,
    salaryMin: row.salaryMin ?? row.salary_annual_min ?? null,
    salaryMax: row.salaryMax ?? row.salary_annual_max ?? null,
    salaryAnchorMin: row.salaryAnchorMin ?? row.salary_anchor_min ?? null,
    salaryAnchorMax: row.salaryAnchorMax ?? row.salary_anchor_max ?? null,
    salaryBasis: row.salaryBasis ?? row.salary_anchor_basis ?? (row.salaryMin != null || row.salary_annual_min != null ? 'listed' : 'not_listed'),
    daysOpen: Number(row.daysOpen ?? row.days_open ?? 0),
    freshness,
    aiTools: Array.isArray(row.aiTools ?? row.ai_tools_mentioned) ? (row.aiTools ?? row.ai_tools_mentioned) : [],
    aiWorkflows: Array.isArray(row.aiWorkflows ?? row.ai_workflow_tags) ? (row.aiWorkflows ?? row.ai_workflow_tags) : [],
    applyUrl: row.applyUrl ?? row.apply_url ?? null,
    atsDirect: Boolean(row.atsDirect ?? row.ats_direct),
    isStaffing: Boolean(row.isStaffing ?? row.is_staffing_agency ?? isStaffingAgency(row.company ?? row.company_name)),
  }
}

export async function queryOpenings({
  soc = '',
  track = '',
  cbsa = '',
  remote = false,
  freshOnly = false,
  includeStale = false,
  includeInternships = true,
  roleKind = '',
  limit = 12,
} = {}) {
  const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), 50)
  const cleanSoc = String(soc || '').trim()
  const cleanTrack = String(track || '').trim().toLowerCase()
  const cleanCbsa = String(cbsa || '').trim()
  const cleanRoleKind = String(roleKind || '').trim().toLowerCase()
  const catalog = await loadPublicCatalog()
  const occ = cleanSoc ? catalog.occBySoc.get(cleanSoc) : null
  const coverageCaveat = getSectorCoverageCaveat(cleanSoc || (cleanTrack === 'accounting' ? '13-2011' : cleanTrack === 'marketing' ? '13-1161' : '15-1252'))

  // Live Neon path when JOB_INDEX_DATABASE_URL is configured
  if (jobServeConfigured()) {
    try {
      const clauses = ['1 = 1']
      const params = []
      if (cleanSoc) {
        params.push(cleanSoc)
        clauses.push(`field_report_soc = $${params.length}`)
      }
      if (cleanTrack) {
        params.push(cleanTrack)
        clauses.push(`dearcc_track = $${params.length}`)
      }
      if (cleanCbsa) {
        params.push(cleanCbsa)
        clauses.push(`cbsa_code = $${params.length}`)
      }
      if (remote) {
        clauses.push(`remote_eligible = true`)
      }
      if (freshOnly) {
        clauses.push(`days_open <= 2`)
      } else if (!includeStale) {
        clauses.push(`ghost_risk <> 'high'`)
      }
      if (cleanRoleKind) {
        params.push(cleanRoleKind)
        clauses.push(`role_kind = $${params.length}`)
      } else if (!includeInternships) {
        clauses.push(`role_kind <> 'internship'`)
      }
      params.push(safeLimit)
      const rows = await neonHttpQuery(
        `SELECT listing_id, company_name, company_size_band, title, role_kind, dearcc_track,
                field_report_soc, city, state_code, cbsa_code, remote_eligible, experience_level,
                education_min, salary_annual_min, salary_annual_max, salary_anchor_min,
                salary_anchor_max, salary_anchor_basis, days_open, ai_tools_mentioned,
                ai_workflow_tags, apply_url, ats_direct, is_staffing_agency
         FROM job_serve.serving_active
         WHERE ${clauses.join(' AND ')}
         ORDER BY days_open ASC, first_seen_at DESC
         LIMIT $${params.length}`,
        params,
      )
      if (rows && rows.length > 0) {
        const openings = rows.map(formatOpeningRow)
        return {
          mode: 'live',
          snapshot: SNAPSHOT_AUDIT,
          occupation: occ ? { soc: occ.soc, title: occ.title, entrySalary: occ.entrySalary, medianSalary: occ.medianSalary } : null,
          coverageCaveat,
          surge: EMPLOYER_SURGES.find((s) => s.track === cleanTrack) || EMPLOYER_SURGES[0],
          openings,
          staleHiddenCount: 0,
        }
      }
    } catch {
      // Fall through cleanly to snapshot_baseline so Field Report never returns 500
    }
  }

  let items = BASELINE_OPENINGS.map(formatOpeningRow)
  if (cleanTrack) {
    items = items.filter((o) => o.track === cleanTrack)
  } else if (cleanSoc) {
    const exact = items.filter((o) => o.soc === cleanSoc)
    if (exact.length > 0) items = exact
  }
  if (cleanCbsa) {
    const cbsaMatches = items.filter((o) => o.cbsaCode === cleanCbsa || o.remote)
    if (cbsaMatches.length > 0) items = cbsaMatches
  }
  if (remote) {
    items = items.filter((o) => o.remote)
  }
  if (cleanRoleKind) {
    items = items.filter((o) => o.roleKind === cleanRoleKind)
  } else if (!includeInternships) {
    items = items.filter((o) => o.roleKind !== 'internship')
  }

  const staleHiddenCount = includeStale ? 0 : items.filter((o) => o.freshness.hideByDefault).length
  if (freshOnly) {
    items = items.filter((o) => o.freshness.state === 'fresh_48h')
  } else if (!includeStale) {
    items = items.filter((o) => !o.freshness.hideByDefault)
  }

  return {
    mode: 'snapshot_baseline',
    snapshot: SNAPSHOT_AUDIT,
    occupation: occ ? { soc: occ.soc, title: occ.title, entrySalary: occ.entrySalary, medianSalary: occ.medianSalary } : null,
    coverageCaveat,
    surge: EMPLOYER_SURGES.find((s) => s.track === cleanTrack) || EMPLOYER_SURGES[0],
    openings: items.slice(0, safeLimit),
    staleHiddenCount,
  }
}

/**
 * Run Flow 2 Search Diagnostic against verified 20261217A distributions and pasted roles.
 */
export async function runSearchDiagnostic({ direction = '', city = '', remoteOk = true, recentApplications = '' } = {}) {
  const cleanDir = String(direction || '').trim()
  const cleanCity = String(city || '').trim()
  const pastedLines = String(recentApplications || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  const inferredTrack = detectDearccTrack({ title: cleanDir }) || 'marketing'
  const openingResult = await queryOpenings({ track: inferredTrack, limit: 5 })

  const megaFirmHits = pastedLines.filter((line) =>
    /\b(google|meta|amazon|microsoft|apple|netflix|deloitte|pwc|ey|kpmg|jpmorgan|goldman|mckinsey|accenture|salesforce|oracle|ibm)\b/i.test(line),
  ).length
  const enterpriseFocusPct =
    pastedLines.length > 0 ? Math.round((megaFirmHits / pastedLines.length) * 100) : SNAPSHOT_AUDIT.enterpriseSharePct

  const findings = [
    {
      id: 'stale-filter',
      headline: `${SNAPSHOT_AUDIT.staleOver60dPct}% of listings on major boards have been open over 60 days`,
      detail: 'Filtering to roles first seen within 48 hours removes reposted listings before you spend time tailoring a resume.',
      metric: `${SNAPSHOT_AUDIT.staleOver60dPct}%`,
      action: 'Default your weekly queue to Fresh 48h direct company ATS postings.',
    },
    {
      id: 'enterprise-skew',
      headline:
        pastedLines.length > 0 && enterpriseFocusPct >= 50
          ? `${enterpriseFocusPct}% of your recent applications target 1,000+ employee firms`
          : `${SNAPSHOT_AUDIT.enterpriseSharePct}% of web job listings come from 1,000+ employee firms`,
      detail: 'Mid-size teams (50 to 999 people) move faster and respond more often to direct portfolio outreach than enterprise portals.',
      metric: `${enterpriseFocusPct}%`,
      action: 'Split your weekly applications: 3 mid-size direct teams + 2 larger employers.',
    },
    {
      id: 'ai-gap',
      headline: `Senior roles mention AI at ${SNAPSHOT_AUDIT.aiMentionSeniorPct}% vs ${SNAPSHOT_AUDIT.aiMentionEntryPct}% for entry roles`,
      detail: 'Hiring managers rarely write AI tools into junior descriptions, then test for applied workflow fluency in interviews.',
      metric: `${SNAPSHOT_AUDIT.aiMentionSeniorPct}% vs ${SNAPSHOT_AUDIT.aiMentionEntryPct}%`,
      action: 'Bring one scoped weekend artifact and a 4-minute walkthrough to every screen.',
    },
  ]

  if (cleanCity) {
    findings.push({
      id: 'location-scope',
      headline: remoteOk ? `Pairing ${cleanCity} with US remote widens early-career supply` : `Focused on ${cleanCity} metro openings`,
      detail: 'Only 2.25% of all US postings are explicitly remote-eligible. Keeping one metro anchor plus adjacent cities protects your reply rate.',
      metric: `${SNAPSHOT_AUDIT.remoteEligiblePct}% remote`,
      action: remoteOk ? `Track ${cleanCity} direct employers first, then add remote-eligible startups.` : `Watch direct company pages across ${cleanCity}.`,
    })
  }

  return {
    mode: openingResult.mode,
    snapshot: SNAPSHOT_AUDIT,
    inferredTrack,
    direction: cleanDir,
    city: cleanCity || 'National US',
    remoteOk: Boolean(remoteOk),
    pastedCount: pastedLines.length,
    findings,
    coverageCaveat: openingResult.coverageCaveat,
    recommendedOpenings: openingResult.openings,
  }
}

export async function queryCampusInternships({ cip = '', track = '', cbsa = '', mode = 'internship', remote = false } = {}) {
  const roleKind = mode === 'internship' ? 'internship' : ''
  const result = await queryOpenings({
    track,
    cbsa,
    remote,
    roleKind,
    includeInternships: true,
    includeStale: false,
    limit: 16,
  })
  return {
    ...result,
    cip: String(cip || '').trim() || null,
    filterMode: mode,
    nonprofitAttribution: 'Free tool by dearCC, a program of New Work Foundation, a 501(c)(3) nonprofit.',
  }
}
