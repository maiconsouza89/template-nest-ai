// Architecture rules, checked by `pnpm lint:arch`. Every rule is an error
// and there is no baseline of known violations: fix the code, not the rule.
// Explained in docs/api/reference/arquitetura.md.

// Infrastructure modules. Every other folder of src/ is a feature.
const INFRA = 'config|database|http|mail|health|storage';
const FEATURE = `^src/(?!(?:${INFRA})/)([^/]+)/`;

// Test code: unit specs beside the code, the suites in test/, Vitest configs.
const TEST_CODE = ['[.-]spec\\.ts$', '^test/', '^vitest\\.config'];

/** Matches an npm package whether or not it is installed. */
const pkg = (names) => `(^|node_modules/)(${names})(/|$)`;
const DATA_ACCESS = pkg('drizzle-orm|pg');
// The types of the client and of the `TransactionHost` that hands it out.
const CLIENT_TYPES = '^src/database/database\\.ts$';

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    // ── Boundaries between features ─────────────────────────────────────────
    {
      name: 'feature-public-files-only',
      comment:
        'A feature uses another only through its public files: *.module.ts, *.service.ts, ' +
        '*.table.ts, *.errors.ts and *.mapper.ts. Repositories, controllers, policies and schemas are private.',
      severity: 'error',
      from: { path: FEATURE },
      to: {
        path: FEATURE,
        pathNot: ['^src/$1/', '\\.(module|service|table|errors|mapper)\\.ts$'],
      },
    },
    {
      name: 'infra-not-to-feature',
      comment:
        'Infrastructure modules (config, database, http, mail, health, storage) do not know the features.',
      severity: 'error',
      from: { path: `^src/(${INFRA})/` },
      to: { path: FEATURE },
    },

    // ── Layers ──────────────────────────────────────────────────────────────
    {
      name: 'controller-not-to-data',
      comment:
        'A controller only does HTTP: it reaches data through the service, never through a repository, a table, the driver, the client or a transaction.',
      severity: 'error',
      from: { path: '\\.controller\\.ts$' },
      to: {
        path: [
          '\\.(repository|table)\\.ts$',
          DATA_ACCESS,
          CLIENT_TYPES,
          pkg('@nestjs-cls/transactional'),
        ],
      },
    },
    {
      name: 'service-not-to-http-or-driver',
      comment:
        'A service holds the rules: it knows neither HTTP (controllers, platform types) nor the database driver or client. ' +
        'It opens a transaction with @Transactional() and leaves txHost.tx to the repositories.',
      severity: 'error',
      from: { path: '\\.service\\.ts$' },
      to: {
        path: [
          '\\.controller\\.ts$',
          DATA_ACCESS,
          CLIENT_TYPES,
          pkg('@nestjs/platform-[^/]+'),
        ],
      },
    },
    {
      name: 'repository-not-to-upper-layers',
      comment:
        'A repository holds the queries and knows neither services nor controllers.',
      severity: 'error',
      from: { path: '\\.repository\\.ts$' },
      to: { path: '\\.(service|controller)\\.ts$' },
    },
    {
      name: 'data-access-only-in-data-files',
      comment:
        'drizzle-orm and pg are used only in src/database/ and in *.repository.ts, *.table.ts and *.store.ts ' +
        '(and their tests), and in test/database/, which creates the databases of the tests.',
      severity: 'error',
      from: {
        path: '^(src|test)/',
        pathNot: ['^(src|test)/database/', '\\.(repository|table|store)\\.'],
      },
      to: { path: DATA_ACCESS },
    },
    {
      name: 'database-client-only-in-database',
      comment:
        'Only src/database/ injects the Drizzle client (@nestjs/drizzle). A repository or store that held it ' +
        'would run outside the transaction of @Transactional(): they inject TransactionHost and query through txHost.tx.',
      severity: 'error',
      from: { path: '^src/', pathNot: '^src/database/' },
      to: { path: pkg('@nestjs/drizzle') },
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
      comment: 'A file nothing imports is dead code: use it or delete it.',
      severity: 'error',
      from: {
        orphan: true,
        pathNot: [
          '^src/main\\.ts$',
          '\\.cli\\.ts$',
          '\\.d\\.ts$',
          '(^|/)\\.[^/]+\\.(c?js|json)$',
          ...TEST_CODE,
        ],
      },
      to: {},
    },
    {
      name: 'not-to-dev-dep',
      comment:
        'Production code only imports "dependencies": the production image is installed without devDependencies.',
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
      comment: 'Production code does not import specs or test helpers.',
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
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      mainFields: ['module', 'main', 'types', 'typings'],
    },
    // `pnpm arch:graph` renders readable node names.
    reporterOptions: { mermaid: { minify: false } },
  },
};
