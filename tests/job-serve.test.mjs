import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  LOCATION_OVERRIDES,
  annualizeSalary,
  classifyListingFreshness,
  detectDearccTrack,
  detectRoleKind,
  getSectorCoverageCaveat,
  isStaffingAgency,
  normalizeTitleForMapping,
  resolveLocationKey,
} from '../server/jobServeData.mjs'
import {
  queryCampusInternships,
  queryOpenings,
  runSearchDiagnostic,
} from '../server/jobServeClient.mjs'
import { handleJobsMcp } from '../server/jobServeApi.mjs'
import { composeFresh48BriefEmail } from '../server/emailTemplates.mjs'

test('location resolver fixes all 11 principal cities and Puerto Rico territories', () => {
  const expected = [
    ['Raleigh', 'NC', '39580'],
    ['Cary', 'NC', '39580'],
    ['Durham', 'NC', '20500'],
    ['Oklahoma City', 'OK', '36420'],
    ['Omaha', 'NE', '36540'],
    ['Lincoln', 'NE', '30700'],
    ['Des Moines', 'IA', '19780'],
    ['Huntsville', 'AL', '26620'],
    ['Rochester', 'NY', '40380'],
    ['Corpus Christi', 'TX', '18580'],
    ['Mountain View', 'CA', '41940'],
    ['San Juan', 'PR', '41980'],
  ]
  for (const [city, state, cbsa] of expected) {
    const resolved = resolveLocationKey({ city, state })
    assert.equal(resolved.cbsaCode, cbsa, `${city}, ${state} should resolve to ${cbsa}`)
    assert.equal(resolved.status, 'override')
  }
  assert.ok(Object.keys(LOCATION_OVERRIDES).length >= 19)
})

test('location resolver applies single-CBSA consensus and place-over-township preference', () => {
  const singleCbsa = resolveLocationKey({
    city: 'Exampleville',
    state: 'NE',
    candidates: [
      { cbsaCode: '36540', cbsaName: 'Omaha-Council Bluffs, NE-IA', placeType: 'incorporated_place' },
      { cbsaCode: '36540', cbsaName: 'Omaha-Council Bluffs, NE-IA', placeType: 'township' },
    ],
  })
  assert.equal(singleCbsa.status, 'mapped')
  assert.equal(singleCbsa.method, 'single_cbsa_consensus')
  assert.equal(singleCbsa.cbsaCode, '36540')

  const placePref = resolveLocationKey({
    city: 'Twinname',
    state: 'NC',
    candidates: [
      { cbsaCode: '39580', cbsaName: 'Raleigh-Cary, NC', placeType: 'incorporated_place' },
      { cbsaCode: '99999', cbsaName: 'Rural Township', placeType: 'township' },
    ],
  })
  assert.equal(placePref.status, 'mapped')
  assert.equal(placePref.method, 'place_over_township')
  assert.equal(placePref.cbsaCode, '39580')

  const remote = resolveLocationKey({ city: 'Remote', state: '' })
  assert.equal(remote.status, 'remote_only')
})

test('occupation normalizer detects internships, strips noise, and classifies dearCC tracks', () => {
  assert.equal(detectRoleKind('Summer 2026 Software Engineering Intern ($45/hr)'), 'internship')
  assert.equal(detectRoleKind('Forward Deployed Software Engineer'), 'job')
  assert.equal(
    normalizeTitleForMapping('Summer 2026 Software Engineering Intern ($45/hr) - Remote'),
    'software engineering',
  )
  assert.equal(detectDearccTrack({ title: 'Forward Deployed AI Engineer' }), 'forward_deployed')
  assert.equal(detectDearccTrack({ title: 'Staff Accountant', soc: '13-2011' }), 'accounting')
  assert.equal(detectDearccTrack({ title: 'Growth Marketing Associate', soc: '13-1161' }), 'marketing')
  assert.equal(detectDearccTrack({ title: 'Backend Software Engineer', soc: '15-1252' }), 'software_engineering')
})

test('salary annualizer normalizes hourly/monthly/annual values and guards bad periods', () => {
  const hourly = annualizeSalary({ min: 35, max: 45, period: 'hour' })
  assert.equal(hourly.valid, true)
  assert.equal(hourly.annualMin, 72800)
  assert.equal(hourly.annualMax, 93600)

  const mislabeledHourly = annualizeSalary({ min: 40, max: 50, period: 'year' })
  assert.equal(mislabeledHourly.valid, true)
  assert.equal(mislabeledHourly.annualMin, 83200)

  const nonUsd = annualizeSalary({ min: 80000, max: 90000, period: 'year', currency: 'CAD' })
  assert.equal(nonUsd.valid, false)
})

test('freshness, staffing, and thin-sector caveats enforce honesty', () => {
  assert.equal(classifyListingFreshness({ daysOpen: 1, repostCount: 0 }).state, 'fresh_48h')
  assert.equal(classifyListingFreshness({ daysOpen: 75, repostCount: 2 }).hideByDefault, true)
  assert.equal(isStaffingAgency('Robert Half Technology'), true)
  assert.equal(isStaffingAgency('Stripe'), false)

  const edu = getSectorCoverageCaveat('25-2021')
  assert.equal(edu.isThin, true)
  assert.equal(edu.repIndex, 0.2)
  assert.ok(edu.exitRamps.length >= 2)
})

test('openings, diagnostic, internships, and Fresh-48 email work cleanly in zero-DB baseline mode', async () => {
  const openings = await queryOpenings({ track: 'forward_deployed', freshOnly: true })
  assert.equal(openings.mode, 'snapshot_baseline')
  assert.ok(openings.openings.length >= 2)
  assert.ok(openings.openings.every((o) => o.freshness.state === 'fresh_48h'))

  const diag = await runSearchDiagnostic({
    direction: 'Marketing roles at HubSpot',
    city: 'Raleigh',
    remoteOk: true,
    recentApplications: 'Marketing Analyst at Google\nBrand Associate at Meta',
  })
  assert.equal(diag.inferredTrack, 'marketing')
  assert.ok(diag.findings.length >= 3)

  const campus = await queryCampusInternships({ mode: 'internship' })
  assert.ok(campus.openings.length >= 3)
  assert.ok(campus.openings.every((o) => o.roleKind === 'internship'))
  assert.match(campus.nonprofitAttribution, /New Work Foundation/)

  const email = composeFresh48BriefEmail({
    email: 'grad@example.edu',
    firstName: 'Sam',
    trackLabel: 'Marketing',
    openings: openings.openings,
    surge: openings.surge,
  })
  assert.equal(email.templateId, 'fresh48-weekly-brief')
  assert.match(email.html, /Sam, 5 fresh roles this week\./)
  assert.ok(!email.html.includes('—'), 'email HTML must not contain em dashes')
})

test('read-only MCP endpoint responds to JSON-RPC tools/list and tools/call with coverage_caveat', async () => {
  async function invokeMcp(body) {
    let statusCode = 200
    let payload = ''
    const req = { method: 'POST', url: '/api/jobs/mcp', body }
    const res = {
      setHeader() {},
      set statusCode(code) {
        statusCode = code
      },
      get statusCode() {
        return statusCode
      },
      end(chunk) {
        payload = String(chunk || '')
      },
    }
    await handleJobsMcp(req, res)
    return { statusCode, data: JSON.parse(payload) }
  }

  const list = await invokeMcp({ jsonrpc: '2.0', id: 1, method: 'tools/list' })
  assert.equal(list.statusCode, 200)
  assert.equal(list.data.result.tools.length, 3)

  const pulse = await invokeMcp({
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/call',
    params: { name: 'get_market_pulse', arguments: { soc: '25-2021' } },
  })
  assert.equal(pulse.statusCode, 200)
  assert.equal(pulse.data.result.structuredContent.coverage_caveat.isThin, true)
})
