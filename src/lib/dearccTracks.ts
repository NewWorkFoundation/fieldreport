// dearCC spotlight tracks, AI-era build briefs, and typed API client for /api/jobs/*

export type DearccTrackId =
  | 'marketing'
  | 'accounting'
  | 'software_engineering'
  | 'forward_deployed'

export interface WeekendBrief {
  id: string
  title: string
  summary: string
  hours: string
  tools: string[]
  deliverables: string[]
  promptPack: string
  walkthroughScript: Array<{ minute: string; prompt: string }>
}

export interface DearccTrackMeta {
  id: DearccTrackId
  label: string
  shortLabel: string
  primarySoc: string
  relatedCips: string[]
  slackChannel: string
  doorNote: string
  entryPayBand: string
  aiWorkflows: string[]
  briefs: WeekendBrief[]
}

export const DEARCC_SPOTLIGHT_TRACKS: DearccTrackMeta[] = [
  {
    id: 'marketing',
    label: 'Marketing',
    shortLabel: 'Marketing',
    primarySoc: '13-1161',
    relatedCips: ['52.1401', '09.0903', '09.0101', '52.0201'],
    slackChannel: '#marketing-crew',
    doorNote: 'Entry marketing roles increasingly expect lifecycle attribution, SQL funnel checks, and campaign QA alongside copywriting.',
    entryPayBand: '$68K to $92K',
    aiWorkflows: [
      'Cohort and funnel attribution analysis in SQL or Sheets',
      'Lifecycle onboarding experiment design and QA',
      'Structured competitive messaging tear-downs with Claude or ChatGPT',
      'Paid channel pacing and anomaly alerting',
      'Landing page conversion testing with clear success metrics',
    ],
    briefs: [
      {
        id: 'mk-funnel-audit',
        title: 'Lifecycle funnel audit and 3-test onboarding plan',
        summary: 'Pick a live SaaS product, map its signup-to-activation funnel, and write 3 measurable lifecycle experiments with tracking specs.',
        hours: '6 hours',
        tools: ['Claude or ChatGPT', 'Google Sheets or SQL', 'Loom'],
        deliverables: [
          '1-page funnel teardown showing drop-off hypotheses',
          '3 experiment briefs with primary metric, guardrail metric, and sample size',
          'Draft onboarding email sequence with QA checklist',
        ],
        promptPack: 'Act as a VP of Growth reviewing a candidate lifecycle audit. Critique the hypothesis quality, missing event instrumentation, and how each experiment ties to 30-day retention.',
        walkthroughScript: [
          { minute: '0:00 to 1:00', prompt: 'Name the product, the exact activation leak you spotted, and why it matters to revenue.' },
          { minute: '1:00 to 2:30', prompt: 'Walk through your top experiment, the tracking events required, and the metric that would kill the test.' },
          { minute: '2:30 to 3:30', prompt: 'Explain where you used AI to draft variants and what you manually edited after checking real user flows.' },
          { minute: '3:30 to 4:00', prompt: 'State what you would ship in week one if hired onto their growth team.' },
        ],
      },
      {
        id: 'mk-paid-pacing',
        title: 'Paid search pacing sheet and anomaly detector',
        summary: 'Build a clean campaign pacing dashboard on sample spend data that flags CAC spikes and wasted search terms automatically.',
        hours: '5 hours',
        tools: ['Google Sheets or SQL', 'Claude', 'Looker Studio'],
        deliverables: [
          'Automated daily budget pacing tracker with variance alerts',
          'Search-term waste classification table',
          '1-page weekly memo formatted for a marketing lead',
        ],
        promptPack: 'Review this paid acquisition memo as a demand generation manager. Highlight any vanity metrics and ask two sharp budget-reallocation questions.',
        walkthroughScript: [
          { minute: '0:00 to 1:00', prompt: 'Show the pacing view and point to the exact campaign drifting above target CAC.' },
          { minute: '1:00 to 2:30', prompt: 'Demonstrate how the sheet isolates spend waste vs conversion-rate drops.' },
          { minute: '2:30 to 3:30', prompt: 'Describe how you verified AI-generated formulas against raw numbers.' },
          { minute: '3:30 to 4:00', prompt: 'Share your concrete reallocation call for next Monday.' },
        ],
      },
      {
        id: 'mk-launch-kit',
        title: 'Product launch messaging matrix and competitive teardown',
        summary: 'Compare 4 real competitors in one B2B category, extract positioning gaps from customer reviews, and ship a full launch kit.',
        hours: '6 hours',
        tools: ['Claude or ChatGPT', 'Notion or Docs'],
        deliverables: [
          'Evidence-backed positioning matrix citing real review themes',
          'Homepage hero rewrite and 3 persona battlecards',
          'Launch measurement plan across web, email, and sales enablement',
        ],
        promptPack: 'Pressure-test these positioning claims like a skeptical buyer. Flag every generic phrase and demand concrete proof points.',
        walkthroughScript: [
          { minute: '0:00 to 1:00', prompt: 'Summarize the repeated buyer frustration you found across competitor reviews.' },
          { minute: '1:00 to 2:30', prompt: 'Show the before-and-after messaging and why it clarifies differentiation in 5 seconds.' },
          { minute: '2:30 to 3:30', prompt: 'Explain how you clustered raw reviews using AI while auditing quotes directly.' },
          { minute: '3:30 to 4:00', prompt: 'Explain how you would partner with sales to validate the new battlecard.' },
        ],
      },
    ],
  },
  {
    id: 'accounting',
    label: 'Accounting',
    shortLabel: 'Accounting',
    primarySoc: '13-2011',
    relatedCips: ['52.0301', '52.0801', '52.0305'],
    slackChannel: '#accounting-crew',
    doorNote: 'Routine tie-outs are being automated quickly, raising demand for associates who can audit automated workflows, SQL exports, and variance exceptions.',
    entryPayBand: '$68K to $90K',
    aiWorkflows: [
      'Month-end variance and anomaly triage in Excel or Python',
      'Automated bank and subledger reconciliation checks',
      'ASC 606 revenue-recognition contract checklist review',
      'Workpaper documentation and control-evidence auditing',
      'Multi-entity trial balance cleanups with Power Query or SQL',
    ],
    briefs: [
      {
        id: 'ac-close-recon',
        title: 'Month-end close reconciliation and variance memo',
        summary: 'Take a messy 500-row sample subledger export, automate the tie-out, flag 5 embedded exceptions, and write an audit-ready variance memo.',
        hours: '6 hours',
        tools: ['Excel or Power Query', 'Python or SQL', 'Claude'],
        deliverables: [
          'Reconciled workbook with zero hardcoded adjustments',
          'Exception log isolating timing differences vs posting errors',
          '1-page controller signoff memo with supporting schedules',
        ],
        promptPack: 'Review this month-end reconciliation memo as an audit manager. Check whether every material variance has root cause, dollar impact, and clear journal entry support.',
        walkthroughScript: [
          { minute: '0:00 to 1:00', prompt: 'State the scope of the close tie-out and the materiality threshold you set.' },
          { minute: '1:00 to 2:30', prompt: 'Walk through two exceptions you caught and show the exact correcting entry.' },
          { minute: '2:30 to 3:30', prompt: 'Explain how you used AI to draft reconciliation logic while independently verifying totals.' },
          { minute: '3:30 to 4:00', prompt: 'Describe one preventive control that would stop that exception next quarter.' },
        ],
      },
      {
        id: 'ac-asc606',
        title: 'SaaS ASC 606 contract review and deferred revenue schedule',
        summary: 'Analyze 3 sample B2B annual contracts with implementation fees and usage tiers, then build a clean monthly deferred-revenue rollforward.',
        hours: '6 hours',
        tools: ['Excel', 'Claude'],
        deliverables: [
          '5-step ASC 606 checklist for all 3 contracts',
          '12-month deferred revenue waterfall schedule',
          'Short technical memo explaining standalone selling price allocation',
        ],
        promptPack: 'Act as a technical accounting senior reviewing this ASC 606 memo. Challenge performance obligation bundling and timing assumptions.',
        walkthroughScript: [
          { minute: '0:00 to 1:00', prompt: 'Outline the 3 contract structures and the trickiest revenue-timing clause.' },
          { minute: '1:00 to 2:30', prompt: 'Show how the waterfall ties ending deferred revenue back to billings minus recognized revenue.' },
          { minute: '2:30 to 3:30', prompt: 'Explain how you double-checked authoritative guidance instead of trusting an LLM summary.' },
          { minute: '3:30 to 4:00', prompt: 'Note what fields you would standardize in the CRM to speed up close.' },
        ],
      },
      {
        id: 'ac-ap-controls',
        title: 'Duplicate-invoice detector and AP internal controls brief',
        summary: 'Write a lightweight script or Power Query flow that spots split invoices, duplicate vendor payments, and missing approvals.',
        hours: '5 hours',
        tools: ['Power Query or Python', 'Excel', 'Claude'],
        deliverables: [
          'Automated duplicate and threshold-splitting flag table',
          '3-rule internal control matrix (preventive and detective)',
          'Audit-ready sample test log',
        ],
        promptPack: 'Evaluate these AP detective controls like an external auditor. Identify false positives and one bypass scenario not yet covered.',
        walkthroughScript: [
          { minute: '0:00 to 1:00', prompt: 'Show the raw AP table and the 3 anomaly patterns your check catches.' },
          { minute: '1:00 to 2:30', prompt: 'Run through one caught exception and explain why standard invoice-number matching misses it.' },
          { minute: '2:30 to 3:30', prompt: 'Explain how you validated zero missed rows in your script.' },
          { minute: '3:30 to 4:00', prompt: 'Describe how an accounting team could run this weekly in under 10 minutes.' },
        ],
      },
    ],
  },
  {
    id: 'software_engineering',
    label: 'Software engineering',
    shortLabel: 'Software eng',
    primarySoc: '15-1252',
    relatedCips: ['11.0701', '11.0101', '14.0901', '11.0401'],
    slackChannel: '#swe-crew',
    doorNote: 'Entry engineering screens now look for shipping taste, debugging discipline, automated test coverage, and clean AI-assisted code review.',
    entryPayBand: '$105K to $152K',
    aiWorkflows: [
      'Spec-first coding and scoped PR review with Cursor or Copilot',
      'Automated regression and edge-case test generation',
      'Root-cause log debugging and observability querying',
      'Lightweight evaluation suites for LLM-powered endpoints',
      'Schema migrations with rollback and data-integrity assertions',
    ],
    briefs: [
      {
        id: 'se-reliable-api',
        title: 'Idempotent webhook worker with automated failure-mode tests',
        summary: 'Ship a small API + retry queue that handles duplicate deliveries, timeouts, and partial failures cleanly with an automated test suite.',
        hours: '8 hours',
        tools: ['TypeScript or Python', 'Cursor or Claude', 'Playwright or Node test'],
        deliverables: [
          'Working repo with idempotency keys and dead-letter handling',
          'Automated test suite proving retry safety and latency bounds',
          'Short architecture README explaining tradeoffs and bottlenecks',
        ],
        promptPack: 'Review this pull request as a staff backend engineer. Hunt for race conditions, missing idempotency checks, and brittle mocks.',
        walkthroughScript: [
          { minute: '0:00 to 1:00', prompt: 'Show the architecture diagram and the exact failure modes your worker survives.' },
          { minute: '1:00 to 2:30', prompt: 'Trigger a duplicate webhook and a forced timeout live to prove idempotency.' },
          { minute: '2:30 to 3:30', prompt: 'Explain a bug your AI coding assistant introduced and how your test caught it.' },
          { minute: '3:30 to 4:00', prompt: 'Name the first thing you would change at 100x throughput.' },
        ],
      },
      {
        id: 'se-eval-harness',
        title: 'Structured extraction API with a 30-case eval harness',
        summary: 'Build an endpoint that turns messy unstructured documents into strict JSON schemas, backed by an automated accuracy and latency eval script.',
        hours: '7 hours',
        tools: ['TypeScript or Python', 'Claude or OpenAI API', 'Cursor'],
        deliverables: [
          'Schema-validated extraction service with deterministic fallback',
          '30-case golden dataset with pass/fail score table',
          'Cost and p95 latency comparison across two prompt designs',
        ],
        promptPack: 'Critique this eval suite as an ML systems engineer. Identify leakage, ambiguous ground truth, and missing adversarial cases.',
        walkthroughScript: [
          { minute: '0:00 to 1:00', prompt: 'State the extraction problem and show the pass-rate jump between v1 and v2.' },
          { minute: '1:00 to 2:30', prompt: 'Open two failing edge cases and explain how you fixed schema validation.' },
          { minute: '2:30 to 3:30', prompt: 'Walk through the cost-per-1,000-calls math and latency guardrails.' },
          { minute: '3:30 to 4:00', prompt: 'Explain how you would wire this eval into CI on every prompt edit.' },
        ],
      },
      {
        id: 'se-accessible-ui',
        title: 'Accessible keyboard-first data explorer with URL state',
        summary: 'Build a fast filterable explorer over a public dataset with full keyboard navigation, shareable URL filters, and zero layout shift.',
        hours: '6 hours',
        tools: ['React + TypeScript', 'Cursor', 'Playwright'],
        deliverables: [
          'Live deployed app with URL-synced search and sorting',
          'Playwright check verifying keyboard flow and mobile viewport fit',
          'Performance note covering bundle size and render profiling',
        ],
        promptPack: 'Audit this frontend code as a senior design engineer. Flag focus-management bugs, redundant state, and unnecessary rerenders.',
        walkthroughScript: [
          { minute: '0:00 to 1:00', prompt: 'Demo filtering and keyboard navigation without touching the mouse.' },
          { minute: '1:00 to 2:30', prompt: 'Show how URL state keeps back/forward navigation predictable.' },
          { minute: '2:30 to 3:30', prompt: 'Highlight one Playwright test that caught a mobile overflow bug.' },
          { minute: '3:30 to 4:00', prompt: 'Discuss how you structured data loading to keep first paint fast.' },
        ],
      },
    ],
  },
  {
    id: 'forward_deployed',
    label: 'Forward deployed engineering',
    shortLabel: 'Forward deployed',
    primarySoc: '15-1252',
    relatedCips: ['11.0701', '14.3501', '52.1301', '27.0101'],
    slackChannel: '#fde-crew',
    doorNote: 'Customer-facing engineering teams hire new grads who can scope messy operational problems directly with users and ship reliable prototypes fast.',
    entryPayBand: '$112K to $165K',
    aiWorkflows: [
      'Translating messy customer ops spreadsheets into live data pipelines',
      'Building production LLM workflows with human-in-the-loop review queues',
      'Writing customer-specific evaluation rubrics before rollout',
      'Running live technical discovery and architecture demos',
      'Hardening rapid prototypes into maintainable customer deployments',
    ],
    briefs: [
      {
        id: 'fd-ops-copilot',
        title: 'Customer intake-to-triage prototype with human review queue',
        summary: 'Take a realistic operational bottleneck (claims, logistics, or vendor onboarding), build a working triage tool, and prove time saved.',
        hours: '8 hours',
        tools: ['TypeScript or Python', 'Claude API', 'Cursor', 'Postgres or SQLite'],
        deliverables: [
          'Working web app that ingests messy records and flags confidence',
          'Human review queue logging every override for eval feedback',
          '2-page customer rollout brief covering security and adoption',
        ],
        promptPack: 'Act as a Forward Deployed Engineering hiring manager. Probe how this prototype handles dirty customer data, permissions, and frontline skepticism.',
        walkthroughScript: [
          { minute: '0:00 to 1:00', prompt: 'Frame the customer workflow in plain business terms and state the bottleneck in minutes per ticket.' },
          { minute: '1:00 to 2:30', prompt: 'Demo ingesting an ugly real-world record and resolving a low-confidence flag in the review queue.' },
          { minute: '2:30 to 3:30', prompt: 'Show how operator overrides feed straight back into your evaluation harness.' },
          { minute: '3:30 to 4:00', prompt: 'Lay out your 2-week pilot plan with the customer ops lead.' },
        ],
      },
      {
        id: 'fd-data-bridge',
        title: 'Messy CSV-to-Postgres customer onboarding pipeline',
        summary: 'Build a resilient ingestion utility that normalizes inconsistent customer schemas, surfaces row-level validation errors, and generates a clean readiness report.',
        hours: '6 hours',
        tools: ['Python or Node', 'SQL', 'Cursor'],
        deliverables: [
          'CLI or web importer handling missing columns, bad dates, and duplicates',
          'Plain-English error report an operations partner can fix immediately',
          'Idempotent rerun test suite',
        ],
        promptPack: 'Review this onboarding pipeline as a deployment lead. Ask what happens when a customer sends a 200MB file with shifted columns on Friday night.',
        walkthroughScript: [
          { minute: '0:00 to 1:00', prompt: 'Show the raw broken customer file and the exact onboarding delay it causes.' },
          { minute: '1:00 to 2:30', prompt: 'Run the importer and walk through the self-serve error report.' },
          { minute: '2:30 to 3:30', prompt: 'Explain how you separated deterministic rules from LLM-assisted column mapping.' },
          { minute: '3:30 to 4:00', prompt: 'Share how you would hand this tool off to non-engineering implementation teams.' },
        ],
      },
      {
        id: 'fd-demo-teardown',
        title: 'Executive discovery brief and live integration sandbox',
        summary: 'Pick a real enterprise API, wire a 2-system integration sandbox, and write a crisp technical discovery doc for a non-technical buyer.',
        hours: '6 hours',
        tools: ['TypeScript', 'REST or Webhook API', 'Claude'],
        deliverables: [
          'Live working integration sandbox between two systems',
          '1-page discovery brief mapping buyer goals to technical milestones',
          '4-minute recorded demo script with zero jargon',
        ],
        promptPack: 'Roleplay a skeptical VP of Operations reading this discovery brief. Point out every piece of engineering jargon and ask about rollout timeline.',
        walkthroughScript: [
          { minute: '0:00 to 1:00', prompt: 'Restate the customer goal before showing a single line of code.' },
          { minute: '1:00 to 2:30', prompt: 'Run the live two-system sync and explain what happens on API failure.' },
          { minute: '2:30 to 3:30', prompt: 'Explain what you deliberately left out of week one to ship faster.' },
          { minute: '3:30 to 4:00', prompt: 'Close with the exact decision you need from the customer to start pilot week.' },
        ],
      },
    ],
  },
]

export function getTrackMeta(id?: string | null): DearccTrackMeta {
  const clean = String(id || '').trim().toLowerCase()
  return (
    DEARCC_SPOTLIGHT_TRACKS.find((t) => t.id === clean) ||
    DEARCC_SPOTLIGHT_TRACKS[0]
  )
}

export function inferTrackForCipOrSoc({ cip = '', soc = '' }: { cip?: string; soc?: string }): DearccTrackId {
  const cleanSoc = String(soc || '').trim()
  if (cleanSoc === '13-2011' || cleanSoc === '43-3031') return 'accounting'
  if (cleanSoc === '13-1161' || cleanSoc === '11-2021') return 'marketing'
  if (cleanSoc.startsWith('15-125') || cleanSoc === '15-2051') return 'software_engineering'

  const cleanCip = String(cip || '').trim()
  for (const track of DEARCC_SPOTLIGHT_TRACKS) {
    if (track.relatedCips.includes(cleanCip)) return track.id
  }
  if (cleanCip.startsWith('11.') || cleanCip.startsWith('14.')) return 'software_engineering'
  if (cleanCip.startsWith('52.03') || cleanCip.startsWith('52.08')) return 'accounting'
  return 'marketing'
}

export interface LiveOpening {
  id: string
  title: string
  company: string
  companySizeBand: string | null
  track: string | null
  roleKind: string
  soc: string
  city: string | null
  state: string | null
  cbsaCode: string
  remote: boolean
  experienceLevel: string
  educationMin: string | null
  salaryMin: number | null
  salaryMax: number | null
  salaryAnchorMin: number | null
  salaryAnchorMax: number | null
  salaryBasis: string
  daysOpen: number
  freshness: {
    state: 'fresh_48h' | 'active' | 'aging' | 'stale'
    ghostLevel: 'low' | 'medium' | 'high'
    label: string
    hideByDefault: boolean
  }
  aiTools: string[]
  aiWorkflows: string[]
  applyUrl: string | null
  atsDirect: boolean
  isStaffing: boolean
}

export interface CoverageCaveat {
  isThin: boolean
  socMajor: string
  sector?: string
  repIndex: number
  note: string
  exitRamps: Array<{ label: string; url: string }>
}

export interface OpeningsResponse {
  mode: 'live' | 'snapshot_baseline'
  snapshot: {
    runId: string
    snapshotDate: string
    mappingVersion: string
    totalActiveListings: number
    enterpriseSharePct: number
    staleOver60dPct: number
    aiMentionEntryPct: number
    aiMentionSeniorPct: number
    aiAppliedToolEntryPct: number
    aiAppliedToolSeniorPct: number
    remoteEligiblePct: number
  }
  coverageCaveat: CoverageCaveat
  surge: {
    track: string
    company: string
    city: string
    netNew7d: number
    note: string
  } | null
  openings: LiveOpening[]
  staleHiddenCount: number
}

export interface DiagnosticResponse {
  mode: 'live' | 'snapshot_baseline'
  snapshot: OpeningsResponse['snapshot']
  inferredTrack: string
  direction: string
  city: string
  remoteOk: boolean
  pastedCount: number
  findings: Array<{
    id: string
    headline: string
    detail: string
    metric: string
    action: string
  }>
  coverageCaveat: CoverageCaveat
  recommendedOpenings: LiveOpening[]
}

export function formatOpeningPay(opening: LiveOpening): { text: string; isAnchor: boolean } {
  if (opening.salaryMin && opening.salaryMax) {
    return {
      text: `$${Math.round(opening.salaryMin / 1000)}K to $${Math.round(opening.salaryMax / 1000)}K`,
      isAnchor: false,
    }
  }
  if (opening.salaryAnchorMin && opening.salaryAnchorMax) {
    return {
      text: `Est. $${Math.round(opening.salaryAnchorMin / 1000)}K to $${Math.round(opening.salaryAnchorMax / 1000)}K (cross-state RPP)`,
      isAnchor: true,
    }
  }
  return { text: 'Pay not listed', isAnchor: false }
}

export async function fetchLiveOpenings(params: {
  soc?: string
  track?: string
  cbsa?: string
  remote?: boolean
  freshOnly?: boolean
  includeStale?: boolean
  includeInternships?: boolean
  roleKind?: string
  limit?: number
}): Promise<OpeningsResponse> {
  const qs = new URLSearchParams()
  if (params.soc) qs.set('soc', params.soc)
  if (params.track) qs.set('track', params.track)
  if (params.cbsa) qs.set('cbsa', params.cbsa)
  if (params.remote) qs.set('remote', '1')
  if (params.freshOnly) qs.set('freshOnly', '1')
  if (params.includeStale) qs.set('includeStale', '1')
  if (params.includeInternships === false) qs.set('includeInternships', '0')
  if (params.roleKind) qs.set('roleKind', params.roleKind)
  if (params.limit) qs.set('limit', String(params.limit))
  const res = await fetch(`/api/jobs/openings?${qs.toString()}`)
  if (!res.ok) throw new Error('Could not load openings right now.')
  return res.json() as Promise<OpeningsResponse>
}

export async function postSearchDiagnostic(payload: {
  direction: string
  city: string
  remoteOk: boolean
  recentApplications: string
}): Promise<DiagnosticResponse> {
  const res = await fetch('/api/jobs/diagnostic', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  const data = await res.json()
  if (!res.ok) {
    throw new Error(data?.error || 'Could not run your search check.')
  }
  return data as DiagnosticResponse
}

export async function fetchCampusInternships(params: {
  cip?: string
  track?: string
  cbsa?: string
  mode?: 'internship' | 'new_grad'
  remote?: boolean
}): Promise<OpeningsResponse & { nonprofitAttribution: string }> {
  const qs = new URLSearchParams()
  if (params.cip) qs.set('cip', params.cip)
  if (params.track) qs.set('track', params.track)
  if (params.cbsa) qs.set('cbsa', params.cbsa)
  if (params.mode) qs.set('mode', params.mode)
  if (params.remote) qs.set('remote', '1')
  const res = await fetch(`/api/jobs/internships?${qs.toString()}`)
  if (!res.ok) throw new Error('Could not load campus openings right now.')
  return res.json() as Promise<OpeningsResponse & { nonprofitAttribution: string }>
}
