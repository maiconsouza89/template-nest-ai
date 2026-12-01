import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    // Replace the values of the shell and of `.env`, so a test never reaches
    // the development services. Nothing listens there: the database pool only
    // connects on the first query, and tests swap the mail transport.
    env: {
      DATABASE_URL: 'postgres://test:test@localhost:5432/unused',
      SMTP_URL: 'smtp://localhost:1',
      MAIL_FROM: 'Test <no-reply@example.com>',
      // The defaults, whatever the shell and `.env` say.
      CORS_ORIGINS: '',
      OPENAPI_ENABLED: '',
      TRUST_PROXY: 'false',
    },
  },
});
