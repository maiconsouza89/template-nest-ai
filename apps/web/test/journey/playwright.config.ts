import { defineConfig, devices } from '@playwright/test';

// The journeys, against the real web, API, database and email server. Not run
// on its own: `run.ts` starts them and gives their addresses in JOURNEY_*.
export default defineConfig({
  testDir: '.',
  testMatch: '**/*.journey-spec.ts',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // One stack, whose database each test empties before it starts.
  workers: 1,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: process.env.JOURNEY_WEB_URL, trace: 'on-first-retry' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
