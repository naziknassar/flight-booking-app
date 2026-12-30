import { defineConfig } from '@playwright/test'

const WEB = 3312
const API = 3311

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${WEB}`,
    // Locally, use the installed Chrome. CI installs Playwright's own browser.
    channel: process.env.CI ? undefined : 'chrome',
    reducedMotion: 'reduce',
  },
  webServer: [
    { command: 'npm start -w api', url: `http://localhost:${API}/api/health`, env: { PORT: String(API), CORS_ORIGIN: `http://localhost:${WEB}`, DATABASE_URL: '', DATA_DIR: 'memory://', DUFFEL_ACCESS_TOKEN: '', STRIPE_SECRET_KEY: '' } },
    { command: `npm run build -w web && npx -w web next start --port ${WEB}`, url: `http://localhost:${WEB}`, timeout: 180_000, env: { NEXT_PUBLIC_API_URL: `http://localhost:${API}` } },
  ],
})
