// Renders public/favicon.svg to the PNG app icons (run after editing the SVG).
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'
const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8')
const browser = await chromium.launch()
for (const [size, file, pad] of [[192, 'icon-192.png', 0], [512, 'icon-512.png', 0], [180, 'apple-touch-icon.png', 0]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<body style="margin:0;background:#1a1314">${svg.replace('<svg ', `<svg width="${size - pad * 2}" height="${size - pad * 2}" style="display:block;margin:${pad}px" `)}</body>`)
  await page.screenshot({ path: new URL(`../public/${file}`, import.meta.url).pathname })
}
await browser.close()
