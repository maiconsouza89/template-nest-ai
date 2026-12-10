import { defineConfig, devices } from '@playwright/test';

// Test ports, in the ranges of docs/reference/monorepo.md: front 3xxx, back
// 4xxx. Another pair, for two worktrees to run at the same time, comes from
// E2E_WEB_PORT and E2E_FAKE_API_PORT. `test/e2e/` reaches the fake API
// through FAKE_API_URL.
const WEB_PORT = process.env.E2E_WEB_PORT ?? '3901';
const FAKE_API_PORT = process.env.E2E_FAKE_API_PORT ?? '4901';
const WEB_URL = `http://localhost:${WEB_PORT}`;
const FAKE_API_URL = `http://127.0.0.1:${FAKE_API_PORT}`;
process.env.FAKE_API_URL = FAKE_API_URL;

export default defineConfig({
  testDir: 'test/e2e',
  // The default only finds `*.spec.*` and `*.test.*`.
  testMatch: '**/*.e2e-spec.ts',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // One at a time: the test files share the fake API and its state.
  workers: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: WEB_URL, trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // The server of the production image against the fake API: no Docker, no
  // database. `next build` is not here: the `test:e2e` task depends on
  // `build`.
  webServer: [
    {
      command: 'node test/fake-api.ts',
      env: { PORT: FAKE_API_PORT },
      url: `${FAKE_API_URL}/health`,
      reuseExistingServer: !process.env.CI,
    },
    {
      // The standalone server, with its static files copied as the
      // Dockerfile does: `next start` warns with `output: 'standalone'`.
      command:
        'pnpm run prepare:standalone && node .next/standalone/apps/web/server.js',
      env: {
        API_URL: FAKE_API_URL,
        PORT: WEB_PORT,
        HOSTNAME: 'localhost',
      },
      url: WEB_URL,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
