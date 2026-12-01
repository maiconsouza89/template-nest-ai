import { defineConfig } from 'vitest/config';

// Builds the migrated PGlite database that integration and e2e files copy.
const pgliteModel = './test/database/pglite-model.global-setup.ts';

// A test with a database first loads it (and, in e2e, the whole app), which
// takes seconds on a busy machine or a small CI runner.
const withDatabase = { testTimeout: 15_000, hookTimeout: 30_000 };

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    // Replace the values of the shell and of `.env`, so a test never reaches
    // the development services. Nothing listens there: tests swap the mail
    // transport and get their database from `test/database/`.
    env: {
      DATABASE_URL: 'postgres://test:test@localhost:5432/unused',
      SMTP_URL: 'smtp://localhost:1',
      MAIL_FROM: 'Test <no-reply@example.com>',
      JWT_SECRET: 'test-secret-of-at-least-32-bytes!!',
      EMAIL_VERIFICATION_URL: 'https://app.example.com/verify-email',
      PASSWORD_RESET_URL: 'https://app.example.com/reset-password',
      ACCESS_TOKEN_TTL: '',
      REFRESH_TOKEN_TTL: '',
      // The defaults, whatever the shell and `.env` say.
      CORS_ORIGINS: '',
      OPENAPI_ENABLED: '',
      TRUST_PROXY: 'false',
      KEEP_ALIVE_TIMEOUT_MS: '',
      SHUTDOWN_DELAY_MS: '',
    },
    coverage: {
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.{spec,int-spec,concurrency-spec}.ts'],
    },
    // One project per layer of the test pyramid, told apart by file suffix.
    // Each inherits the options above.
    projects: [
      { extends: true, test: { name: 'unit', include: ['src/**/*.spec.ts'] } },
      {
        extends: true,
        test: {
          name: 'int',
          ...withDatabase,
          include: ['{src,test}/**/*.int-spec.ts'],
          globalSetup: [pgliteModel],
        },
      },
      {
        extends: true,
        test: {
          name: 'e2e',
          ...withDatabase,
          include: ['test/**/*.e2e-spec.ts'],
          globalSetup: [pgliteModel],
        },
      },
      {
        extends: true,
        test: {
          name: 'concurrency',
          ...withDatabase,
          include: ['{src,test}/**/*.concurrency-spec.ts'],
          globalSetup: ['./test/database/postgres-container.global-setup.ts'],
        },
      },
    ],
  },
});
