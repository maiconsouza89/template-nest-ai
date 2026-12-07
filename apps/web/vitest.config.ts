import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Resolves the `@/*` alias of tsconfig.json. Requires Vite 8.
    tsconfigPaths: true,
    alias: {
      // `server-only` throws outside the server of Next.js. Not the
      // `react-server` condition: it would also swap React for its server
      // build.
      'server-only': fileURLToPath(
        new URL('./test/server-only.ts', import.meta.url),
      ),
    },
  },
  test: {
    // Also what makes Testing Library unmount the components between tests.
    globals: true,
    // Told apart by file suffix. Each inherits the options above.
    projects: [
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: ['src/**/*.spec.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: ['src/**/*.spec.tsx'],
        },
      },
    ],
  },
});
