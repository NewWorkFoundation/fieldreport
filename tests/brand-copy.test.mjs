import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const NEW_UI_FILES = [
  'src/lib/dearccTracks.ts',
  'src/components/LiveOpeningsDrawer.tsx',
  'src/pages/GamePlanFlowPage.tsx',
  'src/pages/InterviewBuildPage.tsx',
  'src/pages/CampusEmbedPage.tsx',
  'src/pages/FreshBriefPage.tsx',
  'src/pages/TrackDetailPage.tsx',
  'server/jobServeData.mjs',
]

test('new dearCC UX files obey brand copy and interaction guardrails', () => {
  for (const rel of NEW_UI_FILES) {
    const content = readFileSync(new URL('../' + rel, import.meta.url), 'utf8')
    assert.ok(!content.includes('—'), `${rel} must not contain em dashes`)
    assert.ok(!content.includes('dear[CC]'), `${rel} must write dearCC in prose, not dear[CC]`)
    assert.ok(!/\bautomation risk\b/i.test(content), `${rel} must not say "automation risk"`)
    assert.ok(!/\bAI[- ]safe\b/i.test(content), `${rel} must not say "AI-safe"`)
    assert.ok(!/<button[^>]*\bdisabled\b/.test(content), `${rel} must not disable buttons`)
  }
})
