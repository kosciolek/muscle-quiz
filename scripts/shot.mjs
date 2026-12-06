// Ad-hoc screenshot helper using its own isolated Chromium instance.
// usage: node scripts/shot.mjs <url> <out.png> [steps-json]
// steps: [{"click":"[data-testid=start]"},{"wait":800},{"eval":"..."}]
import { chromium } from '@playwright/test'
const [url, out, stepsJson = '[]'] = process.argv.slice(2)
const browser = await chromium.launch({
  args: (process.env.PW_ARGS ?? '--enable-unsafe-webgpu --enable-unsafe-swiftshader --ignore-gpu-blocklist').split(' '),
})
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })
const logs = []
page.on('console', (m) => logs.push(`${m.type()}: ${m.text()}`))
page.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`))
await page.goto(url)
await page.waitForSelector('[data-ready=true]', { timeout: 60000 }).catch(() => logs.push('viewer not ready'))
await page.waitForTimeout(1200)
for (const s of JSON.parse(stepsJson)) {
  if (s.click) await page.click(s.click)
  if (s.tap) await page.touchscreen.tap(s.tap[0], s.tap[1])
  if (s.wait) await page.waitForTimeout(s.wait)
  if (s.eval) console.log(await page.evaluate(s.eval))
  if (s.shot) await page.screenshot({ path: s.shot })
}
await page.screenshot({ path: out })
console.log('backend:', await page.getAttribute('[data-testid=viewer]', 'data-backend'))
console.log(logs.filter((l) => !l.includes('[vite]')).slice(0, 60).join('\n'))
await browser.close()
