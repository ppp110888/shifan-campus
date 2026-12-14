import { defineConfig, devices } from '@playwright/test'
const data = '.qa/e2e/' + process.pid
export default defineConfig({
  testDir: './e2e',
  workers: 1,
  use: { ...devices['Desktop Edge'], channel: 'msedge', baseURL: 'http://127.0.0.1:18787', viewport: { width: 1366, height: 900 } },
  webServer: {
    command: 'npm run db:init -- --persist-to ' + data + ' && npm run dev:api -- --persist-to ' + data,
    url: 'http://127.0.0.1:18787/api/health',
    timeout: 45000,
  },
})
