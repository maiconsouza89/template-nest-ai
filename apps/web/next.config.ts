import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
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
