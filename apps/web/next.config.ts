import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

// The pages a link of an email opens, with a token in the URL: the browser
// tells no one, not even the web itself, where it came from.
const TOKEN_PAGES = ['/verify-email', '/reset-password', '/accept-invitation'];

const nextConfig: NextConfig = {
  headers: () =>
    TOKEN_PAGES.map((source) => ({
      source,
      headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
    })),
  // A server with only the files it needs, in `.next/standalone`: what the
  // production image runs.
  output: 'standalone',
  // The monorepo root: the dependencies are traced from the root
  // node_modules, and the server lands in `standalone/apps/web/server.js`.
  outputFileTracingRoot: fileURLToPath(new URL('../../', import.meta.url)),
  // Prerenders what does not depend on the request and streams the rest: a
  // component that reads the environment or the API calls `connection()`.
  cacheComponents: true,
  partialPrefetching: true,
  // A `<Link>` to a route that does not exist fails `check-types`.
  typedRoutes: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  experimental: {
    // No upgrade reminders nor feedback prompts in `next dev` and
    // `next build`: an agent runs them, and upgrades come from Dependabot.
    agentUpgrade: false,
    agentFeedback: false,
  },
};

export default nextConfig;
