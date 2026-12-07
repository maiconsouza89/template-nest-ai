import { defineConfig, devices } from '@playwright/test';

// Test ports, in the ranges of docs/reference/monorepo.md: front 3xxx, back
// 4xxx. `test/e2e/` reaches the fake API through FAKE_API_URL.
const WEB_URL = 'http://localhost:3901';
const FAKE_API_URL = 'http://127.0.0.1:4901';
process.env.FAKE_API_URL = FAKE_API_URL;

export default defineConfig({
  testDir: 'test/e2e',
  // The default only finds `*.spec.*` and `*.test.*`.
  testMatch: '**/*.e2e-spec.ts',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: WEB_URL, trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // The production build against the fake API: no Docker, no database.
  // `next build` is not here: the `test:e2e` task depends on `build`.
  webServer: [
    {
      command: 'node test/fake-api.ts',
      env: { PORT: '4901' },
      url: `${FAKE_API_URL}/health`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: 'next start --port 3901',
      env: { API_URL: FAKE_API_URL },
      url: WEB_URL,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
