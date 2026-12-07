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
      env: { PORT: '4901' },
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
        // Only for the tests: the base64 of 32 bytes.
        SESSION_SECRET: Buffer.alloc(32, 'e2e').toString('base64'),
        PORT: '3901',
        HOSTNAME: 'localhost',
      },
      url: WEB_URL,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
