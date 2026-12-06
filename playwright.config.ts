import { defineConfig, devices } from '@playwright/test'

// Own port + own browser instance so it can run alongside other agents/tools.
const PORT = Number(process.env.E2E_PORT ?? 47615)

export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}/muscle-quiz/`,
    ...devices['Pixel 7'],
    serviceWorkers: 'allow',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'mobile-chromium', use: { browserName: 'chromium' } }],
  webServer: {
    command: `pnpm build && pnpm exec vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/muscle-quiz/`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
})
