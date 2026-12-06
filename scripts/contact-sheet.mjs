// Renders the camera focus for every muscle into a contact sheet (QA helper).
// usage: node scripts/contact-sheet.mjs <base-url> <out.png> [ids,comma,separated]
import { chromium } from '@playwright/test'
import { MUSCLES } from '../src/data/muscles.ts'
const [base, out, only] = process.argv.slice(2)
const ids = only ? only.split(',') : MUSCLES.map((m) => m.id)
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 300, height: 400 } })
await page.goto(`${base}?webgl&debug`)
await page.waitForSelector('[data-ready=true]', { timeout: 60000 })
await page.addStyleTag({ content: '#root > *:not(.scene-bg), section, [data-sonner-toaster] { display: none !important }' })
const shots = []
for (const id of ids) {
  const deep = MUSCLES.find((m) => m.id === id).deep
  await page.evaluate(([id, deep]) => { const v = window.__viewer; v.setIdleSpin(false); v.setHighlight(id, { ghost: deep }); v.focus(id, { instant: true }) }, [id, !!deep])
  await page.waitForTimeout(150)
  shots.push({ id, b64: (await page.locator('canvas').screenshot()).toString('base64') })
}
const html = `<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(7,170px);gap:2px;font:10px sans-serif;color:#fff">${shots.map((s) => `<div><img src="data:image/png;base64,${s.b64}" style="width:170px;height:227px;display:block"/>${s.id}</div>`).join('')}</body>`
const sheet = await browser.newPage({ viewport: { width: 7 * 172, height: 400 } })
await sheet.setContent(html)
await sheet.screenshot({ path: out, fullPage: true })
await browser.close()
