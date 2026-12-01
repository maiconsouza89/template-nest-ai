import { defineConfig } from 'drizzle-kit';

// Drizzle Kit runs outside Nest: it loads `.env` itself and reads the URL
// straight from the environment.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/**/*.table.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL! },
});
