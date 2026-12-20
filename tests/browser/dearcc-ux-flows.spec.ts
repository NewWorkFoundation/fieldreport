import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**/api/profile/handoff', (route) =>
    route.fulfill({ status: 401, json: { authenticated: false } }),
  )
})

test('Flow 1: Results page displays Live Openings Drawer with Receipts and Fresh 48h filter', async ({ page }) => {
  await page.goto('/results/11.0701')
  await expect(page.getByRole('heading', { name: /The job market for/ })).toBeVisible()
  const drawer = page.getByRole('region', { name: 'Live openings and hiring reality' })
  await expect(drawer).toBeVisible()
  await expect(drawer.getByRole('button', { name: 'Fresh 48h only' })).toBeVisible()
  await drawer.getByRole('button', { name: 'Receipts' }).click()
  await expect(drawer.getByText(/AI expectation gap:/)).toBeVisible()
})

test('Flow 2: Game Plan 4-step flow validates inline, runs search check, and reaches private PDF plan', async ({ page }) => {
  await page.goto('/plan')
  await expect(page.getByRole('heading', { name: 'Pick a direction, not one job title' })).toBeVisible()

  // Inline validation on press (button is never disabled)
  await page.getByRole('button', { name: 'Run my search check →' }).click()
  await expect(page.getByRole('alert')).toContainText('Tell us a direction')

  await page.getByLabel('What direction are you exploring?').fill('Marketing roles at HubSpot')
  await page.getByLabel('City or ZIP (optional)').fill('Raleigh')
  await page.getByRole('button', { name: 'Run my search check →' }).click()

  await expect(page.getByRole('heading', { name: 'Your search check' })).toBeVisible()
  await expect(page.getByText(/38\.2% of listings on major boards/)).toBeVisible()

  await page.getByRole('button', { name: 'See the AI interview bar →' }).click()
  await expect(page.getByRole('heading', { name: 'The AI bar hiring managers expect' })).toBeVisible()
  await expect(page.getByText('31.2%')).toBeVisible()

  await page.getByRole('button', { name: 'Build my weekly plan →' }).click()
  await expect(page.getByRole('heading', { name: 'Your weekly game plan' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Download private PDF' })).toBeVisible()
})

test('Flow 3: Interview Build page displays 3 briefs and 4-minute walkthrough script', async ({ page }) => {
  await page.goto('/build?track=forward_deployed')
  await expect(page.getByRole('heading', { name: 'Ship one weekend artifact interviewers actually ask about' })).toBeVisible()
  await expect(page.getByText('4-minute interview walkthrough script')).toBeVisible()
  await expect(page.getByText('0:00 to 1:00')).toBeVisible()
})

test('Flow 4: Campus embed renders zero-auth internships without global chrome', async ({ page }) => {
  await page.goto('/embed/campus?mode=internship')
  await expect(page.locator('header')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Active internships and new-grad roles' })).toBeVisible()
  await expect(page.getByText(/New Work Foundation, a 501\(c\)\(3\) nonprofit/)).toBeVisible()
  await expect(page.getByRole('link', { name: 'Build my game plan →' })).toBeVisible()
})

test('Flow 5: Weekly Fresh-48 brief displays fresh roles, surge, and 1-tap tuning', async ({ page }) => {
  await page.goto('/brief?track=marketing')
  await expect(page.getByRole('heading', { name: /5 fresh roles this week in Marketing/ })).toBeVisible()
  await expect(page.getByText(/Hiring surge this week/)).toBeVisible()
  await page.getByRole('button', { name: 'Too senior' }).click()
  await expect(page.getByText(/prioritizing 0 to 1 year entry/)).toBeVisible()
})
