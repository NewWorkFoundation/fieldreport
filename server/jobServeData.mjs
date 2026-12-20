// Pure domain logic and verified 20261217A snapshot baseline for job_serve
// Compatible with both live Neon job_serve queries and zero-DB fallback mode.

export const SNAPSHOT_AUDIT = {
  runId: '20261217A',
  snapshotDate: '2026-12-17',
  mappingVersion: 'mapping-v3-preview',
  totalActiveListings: 4301330,
  enterpriseSharePct: 60.3,
  smallEmployerSharePct: 7.0,
  governmentSharePct: 3.8,
  staleOver60dPct: 38.2,
  aiMentionEntryPct: 4.8,
  aiMentionSeniorPct: 31.2,
  aiAppliedToolEntryPct: 0.7,
  aiAppliedToolSeniorPct: 8.5,
  remoteEligiblePct: 2.25,
}

/** Curated principal-city and territory overrides fixing Phase 1 location blind spots. */
export const LOCATION_OVERRIDES = {
  'raleigh|nc': { cbsaCode: '39580', cbsaName: 'Raleigh-Cary, NC', stateCode: 'NC' },
  'cary|nc': { cbsaCode: '39580', cbsaName: 'Raleigh-Cary, NC', stateCode: 'NC' },
  'durham|nc': { cbsaCode: '20500', cbsaName: 'Durham-Chapel Hill, NC', stateCode: 'NC' },
  'oklahoma city|ok': { cbsaCode: '36420', cbsaName: 'Oklahoma City, OK', stateCode: 'OK' },
  'omaha|ne': { cbsaCode: '36540', cbsaName: 'Omaha-Council Bluffs, NE-IA', stateCode: 'NE' },
  'lincoln|ne': { cbsaCode: '30700', cbsaName: 'Lincoln, NE', stateCode: 'NE' },
  'des moines|ia': { cbsaCode: '19780', cbsaName: 'Des Moines-West Des Moines, IA', stateCode: 'IA' },
  'huntsville|al': { cbsaCode: '26620', cbsaName: 'Huntsville, AL', stateCode: 'AL' },
  'rochester|ny': { cbsaCode: '40380', cbsaName: 'Rochester, NY', stateCode: 'NY' },
  'corpus christi|tx': { cbsaCode: '18580', cbsaName: 'Corpus Christi, TX', stateCode: 'TX' },
  'mountain view|ca': { cbsaCode: '41940', cbsaName: 'San Jose-Sunnyvale-Santa Clara, CA', stateCode: 'CA' },
  'san juan|pr': { cbsaCode: '41980', cbsaName: 'San Juan-Bayamon-Caguas, PR', stateCode: 'PR' },
  'bayamon|pr': { cbsaCode: '41980', cbsaName: 'San Juan-Bayamon-Caguas, PR', stateCode: 'PR' },
  'carolina|pr': { cbsaCode: '41980', cbsaName: 'San Juan-Bayamon-Caguas, PR', stateCode: 'PR' },
  'guaynabo|pr': { cbsaCode: '41980', cbsaName: 'San Juan-Bayamon-Caguas, PR', stateCode: 'PR' },
  'caguas|pr': { cbsaCode: '41980', cbsaName: 'San Juan-Bayamon-Caguas, PR', stateCode: 'PR' },
  'ponce|pr': { cbsaCode: '38660', cbsaName: 'Ponce, PR', stateCode: 'PR' },
  'mayaguez|pr': { cbsaCode: '32420', cbsaName: 'Mayaguez, PR', stateCode: 'PR' },
  'aguadilla|pr': { cbsaCode: '10380', cbsaName: 'Aguadilla, PR', stateCode: 'PR' },
}

/**
 * Resolve a raw city/state + optional candidate CBSAs using mapping-v3 rules:
 * 1) Explicit principal-city / territory override
 * 2) Single-CBSA consensus (resolves Omaha NE and 606 other ambiguous keys)
 * 3) Place-over-township preference when multiple rows exist
 * 4) Remote-only detection
 */
export function resolveLocationKey({ city = '', state = '', candidates = [] }) {
  const cleanCity = String(city || '')
    .trim()
    .toLowerCase()
    .replace(/,\s*[a-z]{2}$/i, '')
    .replace(/\s+/g, ' ')
  const cleanState = String(state || '').trim().toUpperCase()

  if (!cleanCity && !cleanState) {
    return { status: 'unmapped', cbsaCode: 'UNRESOLVED', cbsaName: null, method: 'empty' }
  }
  if (/^(remote|anywhere|work from home|virtual)$/i.test(cleanCity)) {
    return { status: 'remote_only', cbsaCode: 'REMOTE', cbsaName: 'Remote (US)', method: 'remote_keyword' }
  }

  const key = `${cleanCity}|${cleanState.toLowerCase()}`
  if (LOCATION_OVERRIDES[key]) {
    const match = LOCATION_OVERRIDES[key]
    return {
      status: 'override',
      cbsaCode: match.cbsaCode,
      cbsaName: match.cbsaName,
      stateCode: match.stateCode,
      method: 'location_override',
    }
  }

  const validCandidates = Array.isArray(candidates)
    ? candidates.filter((c) => c && c.cbsaCode && c.cbsaCode !== 'UNRESOLVED')
    : []

  const distinctCbsas = [...new Set(validCandidates.map((c) => c.cbsaCode))]
  if (distinctCbsas.length === 1) {
    const chosen = validCandidates[0]
    return {
      status: 'mapped',
      cbsaCode: chosen.cbsaCode,
      cbsaName: chosen.cbsaName || null,
      stateCode: cleanState || chosen.stateCode || null,
      method: validCandidates.length > 1 ? 'single_cbsa_consensus' : 'exact_place',
    }
  }

  const incorporatedPlaces = validCandidates.filter((c) => c.placeType === 'incorporated_place')
  const distinctPlaceCbsas = [...new Set(incorporatedPlaces.map((c) => c.cbsaCode))]
  if (distinctPlaceCbsas.length === 1) {
    const chosen = incorporatedPlaces[0]
    return {
      status: 'mapped',
      cbsaCode: chosen.cbsaCode,
      cbsaName: chosen.cbsaName || null,
      stateCode: cleanState || chosen.stateCode || null,
      method: 'place_over_township',
    }
  }

  if (validCandidates.length > 1) {
    const ranked = [...validCandidates].sort((a, b) => (b.population || 0) - (a.population || 0))
    if ((ranked[0].population || 0) > 0 && (ranked[0].population || 0) >= 3 * (ranked[1].population || 0)) {
      return {
        status: 'mapped',
        cbsaCode: ranked[0].cbsaCode,
        cbsaName: ranked[0].cbsaName || null,
        stateCode: cleanState || ranked[0].stateCode || null,
        method: 'population_tiebreak',
      }
    }
    return { status: 'ambiguous', cbsaCode: 'UNRESOLVED', cbsaName: null, method: 'multi_cbsa_ambiguous' }
  }

  return { status: 'unmapped', cbsaCode: 'UNRESOLVED', cbsaName: null, method: 'no_match' }
}

/** Detect internship / apprenticeship / residency vs regular job before stripping tokens. */
export function detectRoleKind(rawTitle = '') {
  const text = String(rawTitle || '').toLowerCase()
  if (/\b(intern|internship|co-op|coop|summer analyst|summer associate)\b/.test(text)) {
    return 'internship'
  }
  if (/\b(apprentice|apprenticeship)\b/.test(text)) {
    return 'apprenticeship'
  }
  if (/\b(fellow|fellowship|residency|resident)\b/.test(text)) {
    return 'residency'
  }
  return 'job'
}

/** Strip pay fragments, season/year noise, shift suffixes, and location tails for mapping-v3. */
export function normalizeTitleForMapping(rawTitle = '') {
  return String(rawTitle || '')
    .toLowerCase()
    .replace(/\$\s?\d[\d,.]*(?:\s?k)?(?:\s*[-/to]+\s*\$?\s?\d[\d,.]*(?:\s?k)?)?(?:\s*(?:per|\/)\s*(?:hr|hour|yr|year|wk|week|mo|month))?/gi, ' ')
    .replace(/\b(202[4-9]|summer|fall|spring|winter|full[- ]time|part[- ]time|hybrid|remote|on[- ]site|onsite|urgent|hiring now|sign[- ]on bonus)\b/gi, ' ')
    .replace(/\b(intern|internship|co-op|coop|apprentice|apprenticeship)\b/gi, ' ')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9/+& ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Map a title or SOC code onto dearCC spotlight and mentor tracks. */
export function detectDearccTrack({ title = '', soc = '' } = {}) {
  const t = String(title || '').toLowerCase()
  const code = String(soc || '').trim()

  if (
    /\b(forward deployed|solutions engineer|implementation engineer|deployment strategist|ai implementation|customer engineer|field engineer)\b/.test(t)
  ) {
    return 'forward_deployed'
  }
  if (
    /\b(software|developer|full[- ]stack|front[- ]end|back[- ]end|data engineer|ml engineer|machine learning|devops|site reliability|systems engineer)\b/.test(t) ||
    code.startsWith('15-125') ||
    code === '15-2051'
  ) {
    return 'software_engineering'
  }
  if (
    /\b(accountant|accounting|audit|auditor|tax associate|tax staff|bookkeeper|financial reporting|assurance|cpa|controller|payroll)\b/.test(t) ||
    code === '13-2011' ||
    code === '43-3031' ||
    code === '13-2051'
  ) {
    return 'accounting'
  }
  if (
    /\b(marketing|brand|growth|demand gen|seo|sem|paid media|lifecycle|content strategist|social media|communications|copywriter)\b/.test(t) ||
    code === '13-1161' ||
    code === '11-2021' ||
    code === '27-3031'
  ) {
    return 'marketing'
  }
  if (/\b(customer success|account executive|sales development|sdr|bdr|partnerships|revenue operations)\b/.test(t) || code.startsWith('41-')) {
    return 'customer_sales'
  }
  if (/\b(product manager|product analyst|product ops|ux designer|product designer)\b/.test(t)) {
    return 'product'
  }
  if (/\b(teacher|instructor|curriculum|school counselor|education)\b/.test(t) || code.startsWith('25-')) {
    return 'education'
  }
  return null
}

/** Annualize a raw salary min/max and period with outlier guards (Phase 4). */
export function annualizeSalary({ min = null, max = null, period = 'year', currency = 'USD' } = {}) {
  if (currency && String(currency).toUpperCase() !== 'USD') {
    return { annualMin: null, annualMax: null, valid: false, reason: 'non_usd' }
  }
  const p = String(period || 'year').toLowerCase()
  const multipliers = {
    hour: 2080,
    hourly: 2080,
    day: 260,
    daily: 260,
    week: 52,
    weekly: 52,
    month: 12,
    monthly: 12,
    year: 1,
    yearly: 1,
    annual: 1,
    annually: 1,
  }
  const mult = multipliers[p] ?? 1
  const convert = (value) => {
    if (value == null || !Number.isFinite(Number(value))) return null
    let n = Number(value)
    if (n <= 0) return null
    // Guard against hourly values mislabeled as annual or annual values mislabeled as hourly
    if (mult === 1 && n < 200) n *= 2080
    else if (!(mult === 2080 && n > 1000)) n *= mult
    if (n < 15000 || n > 1500000) return null
    return Math.round(n)
  }

  const annualMin = convert(min)
  const annualMax = convert(max)
  if (annualMin == null && annualMax == null) {
    return { annualMin: null, annualMax: null, valid: false, reason: 'out_of_bounds' }
  }
  const low = annualMin ?? annualMax
  const high = annualMax ?? annualMin
  return {
    annualMin: Math.min(low, high),
    annualMax: Math.max(low, high),
    valid: true,
    reason: 'annualized',
  }
}

/** Classify freshness and staleness without using alarmist terms in UI copy. */
export function classifyListingFreshness({ daysOpen = 0, repostCount = 0 } = {}) {
  const days = Math.max(0, Number(daysOpen) || 0)
  const reposts = Math.max(0, Number(repostCount) || 0)
  if (days <= 2 && reposts === 0) {
    return { state: 'fresh_48h', ghostLevel: 'low', label: 'Fresh 48h', hideByDefault: false }
  }
  if (days <= 21 && reposts <= 1) {
    return { state: 'active', ghostLevel: 'low', label: `${days}d open`, hideByDefault: false }
  }
  if (days <= 60 && reposts <= 2) {
    return { state: 'aging', ghostLevel: 'medium', label: `${days}d open`, hideByDefault: false }
  }
  return { state: 'stale', ghostLevel: 'high', label: `Open ${days}d (likely stale)`, hideByDefault: true }
}

const STAFFING_PATTERNS = [
  /\brobert half\b/i,
  /\brandstad\b/i,
  /\badecco\b/i,
  /\bmanpower\b/i,
  /\bkelly services\b/i,
  /\btek ?systems\b/i,
  /\binsight global\b/i,
  /\baerotek\b/i,
  /\bexpress employment\b/i,
  /\bcybercoders\b/i,
  /\bstaffing\b/i,
  /\brecruiting\b/i,
]

export function isStaffingAgency(companyName = '') {
  const name = String(companyName || '')
  return STAFFING_PATTERNS.some((rx) => rx.test(name))
}

/** Honest BLS representation caveats and exit ramps for thin-coverage sectors. */
const THIN_SECTORS = {
  '25': {
    sector: 'Education and teaching',
    repIndex: 0.2,
    note: 'Online corporate job feeds under-represent K-12 and public-school hiring (0.20x vs BLS). Most school districts hire directly.',
    exitRamps: [
      { label: 'SchoolSpring K-12 board', url: 'https://www.schoolspring.com/' },
      { label: 'EdJoin public districts', url: 'https://www.edjoin.org/' },
      { label: 'USAJOBS federal roles', url: 'https://www.usajobs.gov/' },
    ],
  },
  '47': {
    sector: 'Construction and skilled trades',
    repIndex: 0.25,
    note: 'Skilled trade and apprenticeship hiring is heavily under-represented in online job feeds (0.25x vs BLS). Check local union and apprenticeship registries.',
    exitRamps: [
      { label: 'Apprenticeship.gov finder', url: 'https://www.apprenticeship.gov/finder/listings' },
      { label: 'State workforce centers', url: 'https://www.careeronestop.org/' },
    ],
  },
  '51': {
    sector: 'Production and manufacturing',
    repIndex: 0.28,
    note: 'Plant and local manufacturing roles are under-represented in web job aggregators (0.28x vs BLS). Check regional employer career pages directly.',
    exitRamps: [
      { label: 'Apprenticeship.gov finder', url: 'https://www.apprenticeship.gov/finder/listings' },
      { label: 'CareerOneStop local board', url: 'https://www.careeronestop.org/' },
    ],
  },
  '53': {
    sector: 'Transportation and logistics',
    repIndex: 0.38,
    note: 'Local transportation and municipal fleet roles are under-represented in online feeds (0.38x vs BLS).',
    exitRamps: [
      { label: 'GovernmentJobs transit roles', url: 'https://www.governmentjobs.com/' },
      { label: 'USAJOBS federal transit', url: 'https://www.usajobs.gov/' },
    ],
  },
  '21': {
    sector: 'Community and social service',
    repIndex: 0.44,
    note: 'Public-sector and local nonprofit social service roles post heavily on municipal and nonprofit boards.',
    exitRamps: [
      { label: 'Idealist nonprofit roles', url: 'https://www.idealist.org/' },
      { label: 'GovernmentJobs local agencies', url: 'https://www.governmentjobs.com/' },
    ],
  },
}

export function getSectorCoverageCaveat(socCode = '') {
  const major = String(socCode || '').slice(0, 2)
  if (THIN_SECTORS[major]) {
    return {
      isThin: true,
      socMajor: major,
      ...THIN_SECTORS[major],
    }
  }
  return {
    isThin: false,
    socMajor: major || '00',
    repIndex: major === '29' ? 5.2 : 1.0,
    note:
      major === '29'
        ? 'Healthcare postings are over-represented in web feeds (5.20x vs BLS) due to multi-site staffing reposts. Counts shown here are deduplicated.'
        : 'Web job feeds lean toward 1,000+ employee firms (60.3%). Pair live listings with direct company career pages and government boards when relevant.',
    exitRamps: [
      { label: 'USAJOBS public sector', url: 'https://www.usajobs.gov/' },
      { label: 'GovernmentJobs state and city', url: 'https://www.governmentjobs.com/' },
    ],
  }
}

/** Curated snapshot-baseline openings for when JOB_INDEX_DATABASE_URL is not configured. */
export const BASELINE_OPENINGS = [
  // Marketing (13-1161 / 11-2021)
  {
    id: 'mk-01',
    title: 'Growth Marketing Associate',
    company: 'HubSpot',
    companySizeBand: '1000+',
    track: 'marketing',
    roleKind: 'job',
    soc: '13-1161',
    city: 'Boston',
    state: 'MA',
    cbsaCode: '14460',
    remote: true,
    experienceLevel: 'entry',
    educationMin: 'No degree required',
    salaryMin: 72000,
    salaryMax: 88000,
    salaryBasis: 'listed',
    daysOpen: 1,
    repostCount: 0,
    aiTools: ['Claude', 'ChatGPT', 'HubSpot AI'],
    aiWorkflows: ['Lifecycle experiment analysis', 'SQL funnel reporting', 'Campaign QA'],
    applyUrl: 'https://www.hubspot.com/careers',
    atsDirect: true,
    isStaffing: false,
  },
  {
    id: 'mk-02',
    title: 'Lifecycle Marketing Coordinator',
    company: 'Notion',
    companySizeBand: '500-999',
    track: 'marketing',
    roleKind: 'job',
    soc: '13-1161',
    city: 'San Francisco',
    state: 'CA',
    cbsaCode: '41860',
    remote: false,
    experienceLevel: 'entry',
    educationMin: 'Bachelor preferred',
    salaryMin: 82000,
    salaryMax: 98000,
    salaryBasis: 'listed',
    daysOpen: 2,
    repostCount: 0,
    aiTools: ['ChatGPT', 'Claude'],
    aiWorkflows: ['Onboarding copy testing', 'Attribution dashboards', 'Cohort analysis'],
    applyUrl: 'https://www.notion.so/careers',
    atsDirect: true,
    isStaffing: false,
  },
  {
    id: 'mk-03',
    title: 'Demand Generation Analyst',
    company: 'Toast',
    companySizeBand: '1000+',
    track: 'marketing',
    roleKind: 'job',
    soc: '13-1161',
    city: 'Raleigh',
    state: 'NC',
    cbsaCode: '39580',
    remote: false,
    experienceLevel: 'entry',
    educationMin: 'Bachelor preferred',
    salaryMin: null,
    salaryMax: null,
    salaryAnchorMin: 68000,
    salaryAnchorMax: 82000,
    salaryBasis: 'cross_state_rpp_anchor',
    daysOpen: 1,
    repostCount: 0,
    aiTools: ['SQL', 'Looker'],
    aiWorkflows: ['Paid search pacing', 'Pipeline conversion tracking'],
    applyUrl: 'https://careers.toasttab.com/',
    atsDirect: true,
    isStaffing: false,
  },
  {
    id: 'mk-04',
    title: 'Summer Marketing Analytics Intern',
    company: 'Figma',
    companySizeBand: '1000+',
    track: 'marketing',
    roleKind: 'internship',
    soc: '13-1161',
    city: 'New York',
    state: 'NY',
    cbsaCode: '35620',
    remote: false,
    experienceLevel: 'intern',
    educationMin: 'Currently enrolled',
    salaryMin: 66560,
    salaryMax: 74880,
    salaryBasis: 'listed',
    daysOpen: 2,
    repostCount: 0,
    aiTools: ['SQL', 'ChatGPT'],
    aiWorkflows: ['Product launch reporting', 'Landing page experiments'],
    applyUrl: 'https://www.figma.com/careers/',
    atsDirect: true,
    isStaffing: false,
  },
  {
    id: 'mk-05',
    title: 'Paid Media Specialist',
    company: 'Apex Regional Agency',
    companySizeBand: '50-249',
    track: 'marketing',
    roleKind: 'job',
    soc: '13-1161',
    city: 'Austin',
    state: 'TX',
    cbsaCode: '12420',
    remote: true,
    experienceLevel: 'entry',
    educationMin: 'No degree required',
    salaryMin: 60000,
    salaryMax: 70000,
    salaryBasis: 'listed',
    daysOpen: 78,
    repostCount: 3,
    aiTools: [],
    aiWorkflows: ['Ad account pacing'],
    applyUrl: 'https://www.dearcc.org/',
    atsDirect: false,
    isStaffing: false,
  },

  // Accounting (13-2011)
  {
    id: 'ac-01',
    title: 'Audit and Assurance Associate',
    company: 'Grant Thornton',
    companySizeBand: '1000+',
    track: 'accounting',
    roleKind: 'job',
    soc: '13-2011',
    city: 'Chicago',
    state: 'IL',
    cbsaCode: '16980',
    remote: false,
    experienceLevel: 'entry',
    educationMin: 'Accounting degree or CPA track',
    salaryMin: 74000,
    salaryMax: 84000,
    salaryBasis: 'listed',
    daysOpen: 1,
    repostCount: 0,
    aiTools: ['Excel Copilot', 'Alteryx'],
    aiWorkflows: ['Automated variance testing', 'Workpaper reconciliation', 'Journal anomaly review'],
    applyUrl: 'https://www.grantthornton.com/careers',
    atsDirect: true,
    isStaffing: false,
  },
  {
    id: 'ac-02',
    title: 'Staff Accountant, Revenue Operations',
    company: 'Ramp',
    companySizeBand: '500-999',
    track: 'accounting',
    roleKind: 'job',
    soc: '13-2011',
    city: 'New York',
    state: 'NY',
    cbsaCode: '35620',
    remote: false,
    experienceLevel: 'entry',
    educationMin: 'Bachelor preferred',
    salaryMin: 85000,
    salaryMax: 98000,
    salaryBasis: 'listed',
    daysOpen: 2,
    repostCount: 0,
    aiTools: ['SQL', 'NetSuite', 'Claude'],
    aiWorkflows: ['Month-end close automation', 'ASC 606 revenue checks'],
    applyUrl: 'https://ramp.com/careers',
    atsDirect: true,
    isStaffing: false,
  },
  {
    id: 'ac-03',
    title: 'Tax Technology Associate',
    company: 'BDO USA',
    companySizeBand: '1000+',
    track: 'accounting',
    roleKind: 'job',
    soc: '13-2011',
    city: 'Omaha',
    state: 'NE',
    cbsaCode: '36540',
    remote: true,
    experienceLevel: 'entry',
    educationMin: 'Bachelor preferred',
    salaryMin: null,
    salaryMax: null,
    salaryAnchorMin: 68000,
    salaryAnchorMax: 79000,
    salaryBasis: 'cross_state_rpp_anchor',
    daysOpen: 1,
    repostCount: 0,
    aiTools: ['Power Query', 'Python'],
    aiWorkflows: ['Multi-state tax data prep', 'Automated tie-outs'],
    applyUrl: 'https://www.bdo.com/careers',
    atsDirect: true,
    isStaffing: false,
  },
  {
    id: 'ac-04',
    title: 'Summer Audit Intern',
    company: 'RSM US',
    companySizeBand: '1000+',
    track: 'accounting',
    roleKind: 'internship',
    soc: '13-2011',
    city: 'Des Moines',
    state: 'IA',
    cbsaCode: '19780',
    remote: false,
    experienceLevel: 'intern',
    educationMin: 'Currently enrolled',
    salaryMin: 64480,
    salaryMax: 72800,
    salaryBasis: 'listed',
    daysOpen: 2,
    repostCount: 0,
    aiTools: ['Excel', 'Alteryx'],
    aiWorkflows: ['Trial balance testing', 'Control sampling'],
    applyUrl: 'https://rsmus.com/careers.html',
    atsDirect: true,
    isStaffing: false,
  },

  // Software Engineering (15-1252)
  {
    id: 'se-01',
    title: 'Software Engineer I, Product Platform',
    company: 'Stripe',
    companySizeBand: '1000+',
    track: 'software_engineering',
    roleKind: 'job',
    soc: '15-1252',
    city: 'Seattle',
    state: 'WA',
    cbsaCode: '42660',
    remote: true,
    experienceLevel: 'entry',
    educationMin: 'No degree required',
    salaryMin: 132000,
    salaryMax: 158000,
    salaryBasis: 'listed',
    daysOpen: 1,
    repostCount: 0,
    aiTools: ['Cursor', 'GitHub Copilot', 'Claude'],
    aiWorkflows: ['Automated PR test suites', 'API reliability checks', 'Code review synthesis'],
    applyUrl: 'https://stripe.com/jobs',
    atsDirect: true,
    isStaffing: false,
  },
  {
    id: 'se-02',
    title: 'New Grad Full-Stack Engineer',
    company: 'Linear',
    companySizeBand: '50-249',
    track: 'software_engineering',
    roleKind: 'job',
    soc: '15-1252',
    city: 'San Francisco',
    state: 'CA',
    cbsaCode: '41860',
    remote: true,
    experienceLevel: 'entry',
    educationMin: 'No degree required',
    salaryMin: 128000,
    salaryMax: 152000,
    salaryBasis: 'listed',
    daysOpen: 2,
    repostCount: 0,
    aiTools: ['Cursor', 'Claude'],
    aiWorkflows: ['TypeScript client sync', 'End-to-end eval harnesses'],
    applyUrl: 'https://linear.app/careers',
    atsDirect: true,
    isStaffing: false,
  },
  {
    id: 'se-03',
    title: 'Software Engineering Intern, Backend',
    company: 'Datadog',
    companySizeBand: '1000+',
    track: 'software_engineering',
    roleKind: 'internship',
    soc: '15-1252',
    city: 'New York',
    state: 'NY',
    cbsaCode: '35620',
    remote: false,
    experienceLevel: 'intern',
    educationMin: 'Currently enrolled',
    salaryMin: 99840,
    salaryMax: 114400,
    salaryBasis: 'listed',
    daysOpen: 1,
    repostCount: 0,
    aiTools: ['GitHub Copilot', 'Claude'],
    aiWorkflows: ['Distributed trace querying', 'Unit test generation'],
    applyUrl: 'https://careers.datadoghq.com/',
    atsDirect: true,
    isStaffing: false,
  },
  {
    id: 'se-04',
    title: 'Junior Software Developer, Public Health Systems',
    company: 'Nava PBC',
    companySizeBand: '250-499',
    track: 'software_engineering',
    roleKind: 'job',
    soc: '15-1252',
    city: 'San Juan',
    state: 'PR',
    cbsaCode: '41980',
    remote: true,
    experienceLevel: 'entry',
    educationMin: 'No degree required',
    salaryMin: 95000,
    salaryMax: 115000,
    salaryBasis: 'listed',
    daysOpen: 2,
    repostCount: 0,
    aiTools: ['Claude', 'Cursor'],
    aiWorkflows: ['Accessible form engineering', 'Automated WCAG verification'],
    applyUrl: 'https://www.navapbc.com/careers',
    atsDirect: true,
    isStaffing: false,
  },

  // Forward Deployed Engineering (15-1252 / dearCC spotlight)
  {
    id: 'fd-01',
    title: 'Forward Deployed Software Engineer, New Grad',
    company: 'Palantir',
    companySizeBand: '1000+',
    track: 'forward_deployed',
    roleKind: 'job',
    soc: '15-1252',
    city: 'New York',
    state: 'NY',
    cbsaCode: '35620',
    remote: false,
    experienceLevel: 'entry',
    educationMin: 'No degree required',
    salaryMin: 135000,
    salaryMax: 165000,
    salaryBasis: 'listed',
    daysOpen: 1,
    repostCount: 0,
    aiTools: ['Claude', 'Cursor', 'LLM Evals'],
    aiWorkflows: ['Customer workflow scoping', 'Rapid data pipeline prototyping', 'Production evals'],
    applyUrl: 'https://www.palantir.com/careers/',
    atsDirect: true,
    isStaffing: false,
  },
  {
    id: 'fd-02',
    title: 'Forward Deployed AI Engineer',
    company: 'Scale AI',
    companySizeBand: '500-999',
    track: 'forward_deployed',
    roleKind: 'job',
    soc: '15-1252',
    city: 'San Francisco',
    state: 'CA',
    cbsaCode: '41860',
    remote: false,
    experienceLevel: 'entry',
    educationMin: 'No degree required',
    salaryMin: 130000,
    salaryMax: 160000,
    salaryBasis: 'listed',
    daysOpen: 2,
    repostCount: 0,
    aiTools: ['Claude', 'OpenAI API', 'Cursor'],
    aiWorkflows: ['Customer agent integration', 'Evaluation rubrics', 'Latency optimization'],
    applyUrl: 'https://scale.com/careers',
    atsDirect: true,
    isStaffing: false,
  },
  {
    id: 'fd-03',
    title: 'Associate Solutions Engineer',
    company: 'Vercel',
    companySizeBand: '250-499',
    track: 'forward_deployed',
    roleKind: 'job',
    soc: '15-1252',
    city: 'Raleigh',
    state: 'NC',
    cbsaCode: '39580',
    remote: true,
    experienceLevel: 'entry',
    educationMin: 'No degree required',
    salaryMin: 112000,
    salaryMax: 132000,
    salaryBasis: 'listed',
    daysOpen: 1,
    repostCount: 0,
    aiTools: ['AI SDK', 'Cursor', 'Claude'],
    aiWorkflows: ['Live architecture demos', 'Customer migration prototypes'],
    applyUrl: 'https://vercel.com/careers',
    atsDirect: true,
    isStaffing: false,
  },
  {
    id: 'fd-04',
    title: 'Forward Deployed Engineering Intern',
    company: 'Hebbia',
    companySizeBand: '50-249',
    track: 'forward_deployed',
    roleKind: 'internship',
    soc: '15-1252',
    city: 'New York',
    state: 'NY',
    cbsaCode: '35620',
    remote: false,
    experienceLevel: 'intern',
    educationMin: 'Currently enrolled',
    salaryMin: 95680,
    salaryMax: 112320,
    salaryBasis: 'listed',
    daysOpen: 1,
    repostCount: 0,
    aiTools: ['Claude', 'Python', 'RAG Evals'],
    aiWorkflows: ['Document extraction pipelines', 'Client workflow demos'],
    applyUrl: 'https://www.hebbia.com/careers',
    atsDirect: true,
    isStaffing: false,
  },
]

export const EMPLOYER_SURGES = [
  {
    track: 'marketing',
    company: 'HubSpot',
    city: 'Boston, MA / Remote',
    netNew7d: 14,
    note: 'Net-new lifecycle and growth roles opened this week, direct ATS only.',
  },
  {
    track: 'accounting',
    company: 'Ramp',
    city: 'New York, NY',
    netNew7d: 9,
    note: 'Expanding accounting automation and revenue operations associates.',
  },
  {
    track: 'software_engineering',
    company: 'Stripe',
    city: 'Seattle, WA / Remote',
    netNew7d: 18,
    note: 'Early-career platform and developer-tools engineering hiring wave.',
  },
  {
    track: 'forward_deployed',
    company: 'Scale AI',
    city: 'San Francisco, CA / New York, NY',
    netNew7d: 12,
    note: 'Direct customer-facing AI deployment roles open to strong builders.',
  },
]
