import { expect, test, type Page } from '@playwright/test'
import { MUSCLES } from '../src/data/muscles'

// Rendering checks use WebGL (`?webgl`): headless Chromium cannot composite a
// WebGPU canvas into screenshots. WebGPU init itself is checked separately.
const APP = './?webgl'

async function open(page: Page, url = APP) {
  await page.goto(url)
  await expect(page.getByTestId('viewer')).toHaveAttribute('data-ready', 'true', { timeout: 60_000 })
}

async function setLang(page: Page, lang: 'en' | 'pl') {
  await page.getByTestId('open-settings').click()
  await page.getByTestId('lang').locator(`[data-value=${lang}]`).click()
  await page.keyboard.press('Escape')
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => {
    throw e
  })
})

const TOTAL = MUSCLES.length
const TIER1 = MUSCLES.filter((m) => m.tier === 1).length
const enName = (tier: number) => MUSCLES.filter((m) => m.tier === tier).map((m) => m.name.en)

/** Pre-seed progress: every muscle reviewed and not due, except `keep`. */
async function seedAllLearnedExcept(page: Page, keep: string[]) {
  const due = new Date(Date.now() + 30 * 86400e3).toISOString()
  const last = new Date().toISOString()
  const cards = Object.fromEntries(
    MUSCLES.filter((m) => !keep.includes(m.id)).map((m) => [
      m.id,
      { due, stability: 30, difficulty: 5, scheduled_days: 30, reps: 3, lapses: 0, learning_steps: 0, state: 2, last_review: last },
    ]),
  )
  await page.addInitScript((data) => {
    if (!localStorage.getItem('muscle-quiz:v1')) localStorage.setItem('muscle-quiz:v1', data)
  }, JSON.stringify({ v: 1, cards, settings: { lang: 'en', theme: 'dark' }, history: {} }))
}

test('home shows stats and the model loads', async ({ page }) => {
  await open(page)
  await setLang(page, 'en')
  await expect(page.getByTestId('stat-due')).toHaveText('0')
  await expect(page.getByTestId('stat-new')).toHaveText(String(TOTAL))
  await expect(page.getByTestId('stat-learned')).toHaveText(`0/${TOTAL}`)
  await expect(page.getByTestId('stat-streak')).toHaveCount(0)
  await expect(page.getByTestId('start')).toContainText(String(TOTAL))
})

test('quiz flow: essential muscles first, rating, persistence', async ({ page }) => {
  await open(page)
  await setLang(page, 'en')
  await page.getByTestId('start').click()
  await expect(page.getByTestId('session-left')).toContainText(String(TOTAL))

  // Question first, answer hidden
  await expect(page.getByTestId('muscle-name')).toHaveCount(0)
  await page.getByTestId('reveal').click()
  const first = (await page.getByTestId('muscle-name').textContent())!
  expect(enName(1)).toContain(first)
  await expect(page.getByText('Essential')).toBeVisible()
  await expect(page.getByTestId('exercise')).toHaveCount(4)
  await expect(page.getByTestId('exercise').first().locator('[style*="mask"]')).toHaveCount(1) // icon

  // Refocus + x-ray buttons work without errors
  await page.getByTestId('refocus').click()
  await page.getByTestId('xray').click()

  // "Again" keeps the card in the session (re-inserted later)
  await page.getByTestId('grade-1').click()
  await expect(page.getByTestId('session-left')).toContainText(String(TOTAL))
  await page.getByTestId('reveal').click()
  const second = (await page.getByTestId('muscle-name').textContent())!
  expect(second).not.toBe(first)
  expect(enName(1)).toContain(second)
  await page.getByTestId('grade-4').click()
  await expect(page.getByTestId('session-left')).toContainText(String(TOTAL - 1))

  // Progress survives a reload (drop out mid-session)
  await page.reload()
  await expect(page.getByTestId('viewer')).toHaveAttribute('data-ready', 'true', { timeout: 60_000 })
  await expect(page.getByTestId('stat-new')).toHaveText(String(TOTAL - 2))
  await expect(page.getByTestId('stat-learned')).toHaveText(/^1\//)
})

test('all essential muscles come before important ones', async ({ page }) => {
  await open(page)
  await setLang(page, 'en')
  await page.getByTestId('start').click()
  for (let i = 0; i < TIER1; i++) {
    await page.getByTestId('reveal').click()
    expect(enName(1)).toContain(await page.getByTestId('muscle-name').textContent())
    await page.getByTestId('grade-4').click()
  }
  await page.getByTestId('reveal').click()
  expect(enName(2)).toContain(await page.getByTestId('muscle-name').textContent())
})

test('finishing a session', async ({ page }) => {
  await seedAllLearnedExcept(page, ['biceps_brachii', 'sartorius'])
  await open(page)
  await expect(page.getByTestId('start')).toContainText('2')
  await page.getByTestId('start').click()
  await page.getByTestId('reveal').click()
  await expect(page.getByTestId('muscle-name')).toHaveText('Biceps brachii') // tier 1 before tier 3
  await page.getByTestId('grade-4').click()
  await page.getByTestId('reveal').click()
  await expect(page.getByTestId('muscle-name')).toHaveText('Sartorius')
  await page.getByTestId('grade-4').click()
  await expect(page.getByTestId('session-done')).toBeVisible()
  await page.getByTestId('done-home').click()
  await expect(page.getByText('All caught up!')).toBeVisible()
  await expect(page.getByTestId('start')).toHaveCount(0)
  await expect(page.getByTestId('stat-learned')).toHaveText(`${TOTAL}/${TOTAL}`)
})

test('atlas: tap a muscle and search', async ({ page }) => {
  await open(page)
  await setLang(page, 'en')
  await page.getByTestId('open-map').click()
  await page.waitForTimeout(900) // camera settles

  // Tap the middle of the chest
  const box = (await page.getByTestId('viewer').boundingBox())!
  await page.touchscreen.tap(box.x + box.width * 0.42, box.y + box.height * 0.36)
  await expect(page.getByTestId('map-panel')).toBeVisible()
  await expect(page.getByTestId('muscle-name')).not.toBeEmpty()

  // Search from the list (diacritics-insensitive, Polish names searchable)
  await page.getByTestId('open-list').click()
  await page.getByTestId('search').fill('dwuglowy ramienia')
  await page.getByTestId('list-biceps_brachii').click()
  await expect(page.getByTestId('muscle-name')).toHaveText('Biceps brachii')
  await expect(page.getByTestId('exercise').first()).toContainText('curl')
})

test('polish language', async ({ page }) => {
  await open(page)
  await setLang(page, 'pl')
  await expect(page.getByTestId('start')).toContainText('Zacznij sesję')
  await page.getByTestId('start').click()
  await expect(page.getByText('Jaki to mięsień?')).toBeVisible()
  await page.getByTestId('reveal').click()
  const name = (await page.getByTestId('muscle-name').textContent())!
  expect(MUSCLES.filter((m) => m.tier === 1).map((m) => m.name.pl)).toContain(name)
  await expect(page.getByText('Kluczowe')).toBeVisible()
  await expect(page.getByTestId('grades')).toContainText('Nie wiem')
  await expect(page.locator('html')).toHaveAttribute('lang', 'pl')
})

test('model is cached and the app works offline', async ({ page, context }) => {
  await open(page)
  // wait for the service worker to take control, then load again so the model is cached
  await page.waitForFunction(() => navigator.serviceWorker?.controller != null, null, { timeout: 30_000 })
  await page.reload()
  await expect(page.getByTestId('viewer')).toHaveAttribute('data-ready', 'true', { timeout: 60_000 })
  // the model is in the Workbox precache (or the runtime 'models' cache as fallback)
  const cached = await page.evaluate(async () => {
    const urls: string[] = []
    for (const name of await caches.keys()) urls.push(...(await (await caches.open(name)).keys()).map((r) => r.url))
    return urls
  })
  expect(cached.some((u) => u.endsWith('.glb'))).toBe(true)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByTestId('viewer')).toHaveAttribute('data-ready', 'true', { timeout: 60_000 })
  await expect(page.getByTestId('start')).toBeVisible()
})
