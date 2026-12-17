import { defineConfig } from 'vitest/config';

// A project with a database starts PostgreSQL in a container. A test first
// clones its database (and, in e2e, loads the app): seconds on a slow runner.
const withDatabase = {
  globalSetup: ['./test/database/postgres-container.global-setup.ts'],
  testTimeout: 15_000,
  hookTimeout: 30_000,
};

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
      EMAIL_VERIFICATION_URL: 'https://app.example.com/verify-email',
      PASSWORD_RESET_URL: 'https://app.example.com/reset-password',
      ORGANIZATION_INVITATION_URL: 'https://app.example.com/accept-invitation',
      ORGANIZATION_URL: 'https://app.example.com/organizations',
      // Nothing listens there either: the e2e tests point the disk at the
      // container of `test/storage/` (`testStorageConfig`).
      S3_ENDPOINT: 'http://127.0.0.1:1',
      S3_REGION: 'us-east-1',
      S3_BUCKET: 'test-images',
      S3_PUBLIC_URL: 'http://127.0.0.1:1/test-images',
      S3_FORCE_PATH_STYLE: 'true',
      S3_ACCESS_KEY_ID: 'test',
      S3_SECRET_ACCESS_KEY: 'test',
      // The defaults, whatever the shell and `.env` say.
      CORS_ORIGINS: '',
      OPENAPI_ENABLED: '',
      TRUST_PROXY: 'false',
    },
    coverage: {
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.{spec,int-spec}.ts'],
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
          include: ['src/**/*.int-spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'e2e',
          ...withDatabase,
          // The app stores images: RustFS in a container too.
          globalSetup: [
            ...withDatabase.globalSetup,
            './test/storage/rustfs-container.global-setup.ts',
          ],
          include: ['test/**/*.e2e-spec.ts'],
        },
      },
    ],
  },
});
