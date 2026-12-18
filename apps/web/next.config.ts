import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

// The pages a link of an email opens, with a token in the URL: the browser
// tells no one, not even the web itself, where it came from.
// `/register/invitation` is the page of `/register?invitation=`, opened by
// its own path.
const TOKEN_PAGES = [
  '/verify-email',
  '/reset-password',
  '/accept-invitation',
  '/register/invitation',
];
const NO_REFERRER = [{ key: 'Referrer-Policy', value: 'no-referrer' }];

const nextConfig: NextConfig = {
  headers: () => [
    ...TOKEN_PAGES.map((source) => ({ source, headers: NO_REFERRER })),
    // The sign-up from an invitation, and only it: under `no-referrer`, the
    // browser posts a form with `Origin: null`, which the Server Action
    // refuses, and the sign-up of `/register` works without JavaScript.
    {
      source: '/register',
      has: [{ type: 'query', key: 'invitation' }],
      headers: NO_REFERRER,
    },
  ],
  rewrites: async () => ({
    // The sign-up from an invitation has a page of its own: `/register`
    // stays prerendered, its form outside `<Suspense>`, and the other
    // streams with the invitation. The proxy still sees `/register`.
    beforeFiles: [
      {
        source: '/register',
        has: [{ type: 'query', key: 'invitation' }],
        destination: '/register/invitation',
      },
    ],
  }),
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
    serverActions: {
      // The crop of a photo or of a logo goes through a Server Action: up
      // to the 2 MB the API takes, over the 1 MB of Next.
      bodySizeLimit: '2mb',
    },
  },
};

export default nextConfig;
