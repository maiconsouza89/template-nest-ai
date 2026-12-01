// Architecture rules, checked by `npm run lint:arch`. Every rule is an error
// and there is no baseline of known violations: fix the code, not the rule.
// Explained in docs/reference/regras-de-arquitetura.md.

// Infrastructure modules. Every other folder of src/ is a feature.
const INFRA = 'config|database|http|mail|health';
const FEATURE = `^src/(?!(?:${INFRA})/)([^/]+)/`;

// Test code: unit specs beside the code, the suites in test/, Vitest configs.
const TEST_CODE = ['[.-]spec\\.ts$', '^test/', '^vitest\\.config'];

/** Matches an npm package whether or not it is installed. */
const pkg = (names) => `(^|node_modules/)(${names})(/|$)`;
const DATA_ACCESS = pkg('drizzle-orm|pg');
// What controllers and services may not touch: the driver and its Nest wrapper.
const DATABASE_CLIENT = pkg('drizzle-orm|pg|@nestjs/drizzle');

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    // ── Boundaries between features ─────────────────────────────────────────
    {
      name: 'feature-public-files-only',
      comment:
        'A feature uses another only through its public files: *.module.ts, *.service.ts, ' +
        '*.table.ts and *.errors.ts. Repositories, controllers, policies, schemas and mappers are private.',
      severity: 'error',
      from: { path: FEATURE },
      to: {
        path: FEATURE,
        pathNot: ['^src/$1/', '\\.(module|service|table|errors)\\.ts$'],
      },
    },
    {
      name: 'infra-not-to-feature',
      comment:
        'Infrastructure modules (config, database, http, mail, health) do not know the features.',
      severity: 'error',
      from: { path: `^src/(${INFRA})/` },
      to: { path: FEATURE },
    },

    // ── Layers ──────────────────────────────────────────────────────────────
    {
      name: 'controller-not-to-data',
      comment:
        'A controller only does HTTP: it reaches data through the service, never through a repository, a table or the driver.',
      severity: 'error',
      from: { path: '\\.controller\\.ts$' },
      to: { path: ['\\.(repository|table)\\.ts$', DATABASE_CLIENT] },
    },
    {
      name: 'service-not-to-http-or-driver',
      comment:
        'A service holds the rules: it knows neither HTTP (controllers, platform types) nor the database driver. ' +
        'It depends on the repository through its interface and token.',
      severity: 'error',
      from: { path: '\\.service\\.ts$' },
      to: {
        path: [
          '\\.controller\\.ts$',
          DATABASE_CLIENT,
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
      name: 'errors-not-to-nest',
      comment: 'Domain errors are plain classes: no @nestjs/* in *.errors.ts.',
      severity: 'error',
      from: { path: '\\.errors\\.ts$' },
      to: { path: pkg('@nestjs') },
    },
    {
      name: 'data-access-only-in-data-files',
      comment:
        'drizzle-orm and pg are used only in src/database/ and in *.repository.ts, *.table.ts and *.store.ts ' +
        '(and their tests), and in test/database/, which creates the databases of the tests.',
      severity: 'error',
      from: {
        path: '^(src|test)/',
        pathNot: [
          '^(src|test)/database/',
          '\\.(repository|table|store)\\.',
        ],
      },
      to: { path: DATA_ACCESS },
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
      name: 'not-to-unresolvable',
      comment: 'The import points to a file or package that does not exist.',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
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
      name: 'test-libs-only-in-tests',
      comment: 'vitest, PGlite and Testcontainers are test tools.',
      severity: 'error',
      from: { pathNot: TEST_CODE },
      to: { path: pkg('vitest|@electric-sql/pglite|@testcontainers') },
    },
    {
      name: 'no-class-validator',
      comment:
        'All validation is done with Zod: no class-validator or class-transformer.',
      severity: 'error',
      from: {},
      to: { path: pkg('class-validator|class-transformer') },
    },
    {
      name: 'no-non-package-json',
      comment:
        'The package is not declared in package.json, so it only works by accident.',
      severity: 'error',
      from: {},
      to: { dependencyTypes: ['npm-no-pkg', 'npm-unknown'] },
    },
    {
      name: 'no-deprecated-core',
      comment: 'The Node.js core module is deprecated.',
      severity: 'error',
      from: {},
      to: {
        dependencyTypes: ['core'],
        path: [
          '^v8/tools/codemap$',
          '^v8/tools/consarray$',
          '^v8/tools/csvparser$',
          '^v8/tools/logreader$',
          '^v8/tools/profile_view$',
          '^v8/tools/profile$',
          '^v8/tools/SourceMap$',
          '^v8/tools/splaytree$',
          '^v8/tools/tickprocessor-driver$',
          '^v8/tools/tickprocessor$',
          '^node-inspect/lib/_inspect$',
          '^node-inspect/lib/internal/inspect_client$',
          '^node-inspect/lib/internal/inspect_repl$',
          '^punycode$',
          '^domain$',
          '^constants$',
          '^sys$',
          '^_linklist$',
          '^_stream_wrap$',
        ],
      },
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
    // `npm run arch:graph` renders readable node names.
    reporterOptions: { mermaid: { minify: false } },
  },
};
