// Architecture rules, checked by `pnpm lint:arch`. Every rule is an error
// and there is no baseline of known violations: fix the code, not the rule.
// Explained in docs/web/reference/arquitetura.md.

// Test code: unit specs beside the code and everything in test/.
const TEST_CODE = ['\\.spec\\.tsx?$', '^test/'];

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    // ── Direction: app → features → components and lib ──────────────────────
    {
      name: 'not-to-app',
      comment:
        'src/app/ only holds the routes: nothing imports from it. Shared code lives in features/, components/ or lib/.',
      severity: 'error',
      from: { pathNot: ['^src/app/', ...TEST_CODE] },
      to: { path: '^src/app/' },
    },
    {
      name: 'feature-not-to-feature',
      comment:
        'A feature does not import another: what two features share moves to components/ or lib/, or the page composes them.',
      severity: 'error',
      from: { path: '^src/features/([^/]+)/', pathNot: TEST_CODE },
      to: { path: '^src/features/', pathNot: '^src/features/$1/' },
    },
    {
      name: 'flow-not-to-flow',
      comment:
        'A flow of a feature (a subfolder of it) does not import another: what two flows share goes to a file at the root of the feature, or to its form/, the fields its forms share, which belongs to the root.',
      severity: 'error',
      from: { path: '^src/features/([^/]+)/([^/]+)/', pathNot: TEST_CODE },
      to: {
        path: '^src/features/$1/[^/]+/',
        pathNot: ['^src/features/$1/$2/', '^src/features/$1/form/'],
      },
    },
    {
      name: 'feature-root-not-to-flow',
      comment:
        'A file at the root of a feature does not import from its flows: what is shared does not depend on who uses it.',
      severity: 'error',
      from: { path: '^src/features/([^/]+)/[^/]+$', pathNot: TEST_CODE },
      to: { path: '^src/features/$1/[^/]+/' },
    },
    {
      name: 'components-not-to-features-or-app',
      comment:
        'src/components/ is shared UI: it knows neither the features nor the routes.',
      severity: 'error',
      from: { path: '^src/components/', pathNot: TEST_CODE },
      to: { path: '^src/(features|app)/' },
    },
    {
      name: 'lib-not-to-upper-layers',
      comment:
        'src/lib/ is infrastructure: it knows neither the features, the components nor the routes.',
      severity: 'error',
      from: { path: '^src/lib/', pathNot: TEST_CODE },
      to: { path: '^src/(features|components|app)/' },
    },
    {
      name: 'api-client-only-in-features',
      comment:
        'Only a feature and the session call the API: a page or a component gets the data from a data file of src/features/ (*.api.ts), or from src/lib/session/.',
      severity: 'error',
      from: {
        path: '^src/',
        pathNot: [
          '^src/features/',
          '^src/lib/api/',
          '^src/lib/session/',
          ...TEST_CODE,
        ],
      },
      to: { path: '^src/lib/api/' },
    },

    {
      name: 'data-file-no-framework',
      comment:
        'A data file (*.api.ts) gets the ApiClient, calls the API and gives back a plain result: no React, no Next and no session, and the one who calls it makes the client.',
      severity: 'error',
      from: { path: '\\.api\\.ts$', pathNot: TEST_CODE },
      to: {
        path: [
          '(^|/)node_modules/(react|react-dom|next)/',
          '^src/lib/session/',
          '^src/lib/api/request-api\\.ts$',
        ],
      },
    },

    {
      name: 'data-file-gets-the-client',
      comment:
        'A data file (*.api.ts) gets the ApiClient from who calls it, which makes it for the request: it only imports the type of the client.',
      severity: 'error',
      from: { path: '\\.api\\.ts$', pathNot: TEST_CODE },
      to: {
        path: '^src/lib/api/client\\.ts$',
        dependencyTypesNot: ['type-only'],
      },
    },

    // ── Hygiene ─────────────────────────────────────────────────────────────
    {
      name: 'no-circular',
      comment:
        'Circular dependencies make modules impossible to load, test and reason about in isolation.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-orphans',
      comment:
        'A file nothing imports is dead code: use it or delete it. The files of src/app/, instrumentation.ts and proxy.ts are loaded by Next.js.',
      severity: 'error',
      from: {
        orphan: true,
        pathNot: [
          '^src/app/',
          '^src/instrumentation\\.ts$',
          '^src/proxy\\.ts$',
          '\\.d\\.ts$',
          ...TEST_CODE,
        ],
      },
      to: {},
    },
    {
      name: 'not-to-dev-dep',
      comment:
        'The code of the app only imports "dependencies": the production image is installed without devDependencies.',
      severity: 'error',
      from: { path: '^src/', pathNot: TEST_CODE },
      to: {
        dependencyTypes: ['npm-dev'],
        dependencyTypesNot: ['type-only'],
        pathNot: ['node_modules/@types/'],
      },
    },
    {
      name: 'not-to-test-code',
      comment: 'The code of the app does not import specs or test helpers.',
      severity: 'error',
      from: { path: '^src/', pathNot: TEST_CODE },
      to: { path: TEST_CODE },
    },
    {
      name: 'no-non-package-json',
      comment:
        'The package is not declared in package.json, so it only works by accident.',
      severity: 'error',
      from: {},
      to: { dependencyTypes: ['npm-no-pkg', 'npm-unknown'] },
    },
  ],
  options: {
    doNotFollow: { path: ['node_modules'] },
    // Also counts `import type`, which disappears after compilation.
    tsPreCompilationDeps: true,
    // Resolves the `@/*` alias.
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
  },
};
