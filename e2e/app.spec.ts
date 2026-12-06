import { expect, test, type Page } from '@playwright/test'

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

test('home shows stats and the model loads', async ({ page }) => {
  await open(page)
  await setLang(page, 'en')
  await expect(page.getByTestId('stat-due')).toHaveText('0')
  await expect(page.getByTestId('stat-new')).toHaveText('6')
  await expect(page.getByTestId('stat-learned')).toHaveText(/^0\/\d+$/)
  await expect(page.getByTestId('start')).toContainText('6')
})

test('quiz flow: important muscles first, rating, persistence', async ({ page }) => {
  await open(page)
  await setLang(page, 'en')
  await page.getByTestId('start').click()
  await expect(page.getByTestId('session-left')).toContainText('6')

  // Question first, answer hidden
  await expect(page.getByTestId('muscle-name')).toHaveCount(0)
  await page.getByTestId('reveal').click()
  await expect(page.getByTestId('muscle-name')).toHaveText('Pectoralis major – sternocostal head')
  await expect(page.getByTestId('exercise')).toHaveCount(4)
  await expect(page.getByTestId('exercise').first()).toContainText('bench press')
  await expect(page.getByTestId('exercise').first().locator('[style*="mask"]')).toHaveCount(1) // icon

  // Refocus + x-ray buttons work without errors
  await page.getByTestId('refocus').click()
  await page.getByTestId('xray').click()

  // "Again" keeps the card in the session (re-inserted later)
  await page.getByTestId('grade-1').click()
  await expect(page.getByTestId('session-left')).toContainText('6')
  await page.getByTestId('reveal').click()
  await expect(page.getByTestId('muscle-name')).toHaveText('Latissimus dorsi') // 2nd most important
  await page.getByTestId('grade-4').click()
  await expect(page.getByTestId('session-left')).toContainText('5')

  // Progress survives a reload (drop out mid-session)
  await page.reload()
  await expect(page.getByTestId('viewer')).toHaveAttribute('data-ready', 'true', { timeout: 60_000 })
  await expect(page.getByTestId('stat-new')).toHaveText('4')
  await expect(page.getByTestId('stat-learned')).toHaveText(/^1\//)
})

test('finishing a session and learning more', async ({ page }) => {
  await open(page)
  await setLang(page, 'en')
  await page.getByTestId('start').click()
  for (let i = 0; i < 6; i++) {
    await page.getByTestId('reveal').click()
    await page.getByTestId('grade-4').click()
  }
  await expect(page.getByTestId('session-done')).toBeVisible()
  await page.getByTestId('session-done').getByRole('button', { name: 'Back home' }).click()
  await expect(page.getByTestId('learn-more')).toBeVisible()
  await expect(page.getByTestId('stat-new')).toHaveText('0')
  await page.getByTestId('learn-more').click()
  await expect(page.getByTestId('session-left')).toContainText('5')
  await page.getByTestId('reveal').click()
  // 7th most important muscle is next
  await expect(page.getByTestId('muscle-name')).toHaveText('Vastus lateralis')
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
  await expect(page.getByTestId('muscle-name')).toHaveText('Mięsień piersiowy większy – część mostkowo-żebrowa')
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
