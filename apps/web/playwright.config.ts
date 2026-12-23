import { defineConfig, devices } from '@playwright/test';

// Three workers on the machine of who develops; one in the CI, where the
// shards run at the same time. Another number comes from E2E_WORKERS, and not
// from `--workers`: each worker needs its own pair of servers.
const WORKERS = process.env.CI ? 1 : Number(process.env.E2E_WORKERS ?? 3);
const workerIndexes = Array.from({ length: WORKERS }, (_, index) => index);

// The first test ports, in the ranges of docs/reference/monorepo.md: front
// 3xxx, back 4xxx. The worker after uses the port after. Other ones, for two
// worktrees to run at the same time, come from E2E_WEB_PORT and
// E2E_FAKE_API_PORT.
const WEB_PORT = Number(process.env.E2E_WEB_PORT ?? 3901);
const FAKE_API_PORT = Number(process.env.E2E_FAKE_API_PORT ?? 4901);
const webUrl = (worker: number) => `http://localhost:${WEB_PORT + worker}`;
const fakeApiUrl = (worker: number) =>
  `http://127.0.0.1:${FAKE_API_PORT + worker}`;

// Playwright loads this file again in each worker, with its index, from 0 to
// `WORKERS - 1`: each one gets its own servers. In the main process there is
// none. `test/e2e/` reaches the fake API through FAKE_API_URL.
const WORKER_INDEX = Number(process.env.TEST_PARALLEL_INDEX ?? 0);
process.env.FAKE_API_URL = fakeApiUrl(WORKER_INDEX);

export default defineConfig({
  testDir: 'test/e2e',
  // The default only finds `*.spec.*` and `*.test.*`.
  testMatch: '**/*.e2e-spec.ts',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // Each file runs in one worker, one test at a time: they share the fake API
  // of the worker and its state.
  workers: WORKERS,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: webUrl(WORKER_INDEX), trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // For each worker, the server of the production image against a fake API:
  // no Docker, no database. `next build` is not here: the `test:e2e` task
  // depends on `build`.
  webServer: [
    ...workerIndexes.map((worker) => ({
      command: 'node test/fake-api.ts',
      env: { PORT: String(FAKE_API_PORT + worker) },
      url: `${fakeApiUrl(worker)}/health`,
      reuseExistingServer: !process.env.CI,
    })),
    // The standalone server, with its static files copied as the Dockerfile
    // does: `next start` warns with `output: 'standalone'`. Playwright starts
    // a server once the one before answers, so two copies never meet.
    ...workerIndexes.map((worker) => ({
      command:
        'pnpm run prepare:standalone && node .next/standalone/apps/web/server.js',
      env: {
        API_URL: fakeApiUrl(worker),
        PORT: String(WEB_PORT + worker),
        HOSTNAME: 'localhost',
      },
      url: webUrl(worker),
      reuseExistingServer: !process.env.CI,
    })),
  ],
});
