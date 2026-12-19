import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'
const winChrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const engine = process.env.TEST_ENGINE || 'chromium'
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.mjs',
  timeout: 40000,
  workers: 2,
  reporter: 'list',
  use: {
    viewport: { width: 1360, height: 900 },
    baseURL: 'http://127.0.0.1:4186',
    browserName: engine,
    launchOptions: {
      executablePath:
        process.env.TEST_BROWSER ||
        (engine === 'chromium' && existsSync(winChrome) ? winChrome : undefined),
    },
  },
  webServer: {
    command: 'node scripts/serve.mjs',
    url: 'http://127.0.0.1:4186/',
    reuseExistingServer: false,
  },
})
