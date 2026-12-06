import { expect, test } from '@playwright/test'

test.use({ launchOptions: { args: ['--enable-unsafe-webgpu', '--enable-unsafe-swiftshader', '--use-webgpu-adapter=swiftshader'] } })

test('initialises the WebGPU backend when available', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByTestId('viewer')).toHaveAttribute('data-backend', /webgpu|webgl/, { timeout: 60_000 })
  const backend = await page.getByTestId('viewer').getAttribute('data-backend')
  test.info().annotations.push({ type: 'backend', description: backend ?? '' })
  expect(backend).toBe('webgpu')
  await expect(page.getByTestId('viewer')).toHaveAttribute('data-ready', 'true', { timeout: 60_000 })
})
