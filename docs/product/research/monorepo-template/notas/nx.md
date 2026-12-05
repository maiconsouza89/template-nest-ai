# Nx (Nx 24 line, Dec 2026) as the tool to turn the NestJS template into an API + frontend monorepo

Research date: 2026-12-05. Current stable: Nx 24.1.1 (released 2026-12-03); 24.2.0-beta.2 is the latest prerelease ([nrwl/nx releases](https://github.com/nrwl/nx/releases)). Template context checked read-only in `package.json`: `"type": "module"`, NestJS `^12.0.1`, `@nestjs/cli ^12`, TypeScript `^6.0.2`, Vitest `^5.1.2`, Vite `^8`, oxlint `^1.58` plus `oxlint-tsgolint`, dependency-cruiser `^18.9`, `nest build`. Scripts include `lint` (oxlint + `tsc --noEmit` + depcruise + prettier check) and `test` / `test:int` / `test:e2e` (Vitest `--project unit|int|e2e`).

## 1. `nx init` in an existing repo, package-based vs integrated, and the current recommendation (workspaces + TS project references, inferred tasks)

### Takeaway
`nx init` is now a light step. The minimal mode only adds `nx.json`, the `nx` devDependency, cache entries in `.gitignore` and `"nx": {}` in `package.json`, and leaves the npm scripts alone. Nx's current docs no longer frame the choice as "package-based vs integrated". The recommended monorepo setup is package-manager workspaces plus TypeScript project references, kept in sync by the `@nx/js/typescript` plugin, with tasks inferred by plugins from the tools' own config files (the approach first called "Project Crystal"). A single-project repo becomes a monorepo through `nx g convert-to-monorepo` or by moving the app by hand into `apps/<name>`.

### Cited Findings
- `nx init` runs as `npx nx@latest init` from the repo root and works for "a monorepo, a single project, or something in between". Its flags include `--plugins`, `--cacheable`, `--nxCloud` and `--aiAgents`. — [Nx: Start with an existing project](https://nx.dev/docs/getting-started/start-with-existing-project)
- **Minimal mode** creates `nx.json`, adds `nx` to devDependencies, adds the Nx cache dirs to an existing `.gitignore` (it does not create one) and adds `"nx": {}` to `package.json`. Scripts are untouched, and you opt tasks into caching yourself with `cache: true` in `targetDefaults`. — [Nx KB: Adding Nx to your existing project](https://nx.dev/docs/kb/adding-to-existing-project)
- **Guided mode** asks which scripts are cacheable and what they output, then writes `targetDefaults`. Its example is `"build": {"cache": true, "outputs": ["{projectRoot}/.next"]}, "lint": {"cache": true}`. After that, `nx build` runs the `build` npm script through Nx. "Plugins, generators, `project.json` files, and Nx Cloud are all things you can add later, or never." — [Nx KB: Adding Nx to your existing project](https://nx.dev/docs/kb/adding-to-existing-project)
- Plugins are optional. Guided `nx init` asks before rewriting scripts, but `nx add` for a core `@nx/*` plugin rewrites `package.json` scripts to call the inferred task (for example `"lint": "nx eslint:lint"`) unless you pass `--updatePackageScripts=false`. — [Nx KB: Adding Nx to your existing project](https://nx.dev/docs/kb/adding-to-existing-project)
- Converting a standalone repo: `nx g convert-to-monorepo` (`@nx/workspace:convert-to-monorepo`) "will attempt to convert a standalone repo to a monorepo". The manual fallback creates `apps/temp`, moves the root app's files into it, deletes the root project and renames `temp` to the app name. — [Nx KB: Standalone to monorepo](https://nx.dev/docs/kb/standalone-to-monorepo)
- The recommended linking: "use package manager workspaces for project linking instead of TypeScript path aliases", to get TS project-reference performance. — [Nx KB: Switch to workspaces + project references](https://nx.dev/docs/kb/switch-to-workspaces-project-references)
  - Steps: enable `workspaces` in the root `package.json`; set `composite: true` in `tsconfig.base.json`, remove `paths`, `baseUrl` and `rootDir`, use `moduleResolution: "bundler"` and add `customConditions` (for example `"@myorg/source"`); the root `tsconfig.json` has no files and lists `references`; every project gets its own `package.json`, and libs get an `exports` map with the custom condition pointing at `src/index.ts`; register `@nx/js/typescript`; run `nx sync` to maintain the references.
  - Caveats: no circular dependencies (`tsc --build` fails); root-level projects (root `.`) "can't be added as workspace entries"; `nodenext` requires file extensions and is treated as a follow-up; `module: commonjs` conflicts with `moduleResolution: bundler` (TS5095).
- `@nx/js/typescript` options: `compiler` (`tsc`), `typecheck.targetName`, and `build.{targetName, configName: "tsconfig.lib.json", buildDepsName, watchDepsName, skipBuildCheck}`. The typecheck and build tasks are cached. — [Nx: TypeScript introduction (via Context7)](https://nx.dev/docs/technologies/typescript/introduction)
- Nx 22.0 (2025-10-22) made `useLegacyTypescriptPlugin` default to `false` and removed CreateNodes v1. — [Nx changelog](https://nx.dev/changelog)
- Nx 24.0 (2026-10-21): "generators always add inference plugins", and 35 deprecated executors across 14 plugins were removed. Generators no longer accept `addPlugin`. — [Nx changelog](https://nx.dev/changelog); [Nx 24 blog](https://nx.dev/blog/nx-24-release) (2026-10-29)
- Nx 24.1.0: "stop scaffolding apps and libs folders for preset generators" (#37635). — [24.1.0 release notes](https://github.com/nrwl/nx/releases)

### Inferences
- For this template the cheapest first step is `nx init` in minimal mode at the root. The existing `npm run build/lint/test*` scripts keep working, and Nx adds caching on top through `targetDefaults`. Because the root project can't be a workspace entry, a real API + frontend monorepo needs the Nest app moved to something like `apps/api` (and possibly libs to `packages/*`). That move touches the Dockerfile, CI paths, `nest-cli.json`, `drizzle.config.ts`, `vitest.config.ts` and the docs.
- The recommended `moduleResolution: "bundler"` plus `customConditions` collides with an ESM NestJS app that runs on Node directly (it likely uses `nodenext` today; not checked). Nx itself calls `nodenext` a follow-up. Expect tsconfig friction.

### Gaps
- The exact file-level diff of `nx init` in an *npm-workspaces* repo (as opposed to a single package) is only described at a high level. The getting-started page doesn't list prompts.
- No official current page explicitly compares "package-based" and "integrated". The terminology appears to have been dropped from current docs, but I found no statement that announces this.

## 2. @nx/nest and @nx/node: build pipeline, ESM, NestJS 12, Vitest plugin, lint plugins (oxlint)

### Takeaway
NestJS 12 support is very recent: it landed in Nx 24.1.0 on 2026-11-26 and only unblocked installation (PR #36937). `@nx/nest:application` still hardcodes webpack, and open issues show that an ESM Nest app generated by Nx fails (#33993, #36913). For an ESM NestJS 12 app like this template, adopting @nx/nest's build is currently risky. Keeping `nest build` and the Nest CLI as plain npm-script/`nx:run-commands` targets, with Nx only orchestrating and caching them, matches the template's "follow official Nest sources" rule better. `@nx/vitest` (inferred, cacheable `test` target) and `@nx/oxlint` (inferred lint, plus `enforce-module-boundaries`) exist and fit the stack.

### Cited Findings
- **NestJS version support (current docs source):** `@nestjs/core` `^10 || ^11 || ^12`. "NestJS 12 requires Nx 24.1 or later". From 24.1, fresh installs default to v12. Before that (Nx 21 to 24.0) the default was v11. — [nrwl/nx docs source: technologies/node/nest/introduction.mdoc](https://github.com/nrwl/nx/blob/master/astro-docs/src/content/docs/technologies/node/nest/introduction.mdoc)
- The same page:
  - "NestJS 12 ships as ES modules only, so new NestJS 12 projects use Vitest for unit tests by default". Jest can load NestJS 12 only on Node ≥ 24.9, with `NODE_OPTIONS=--experimental-vm-modules`.
  - `@nestjs/schematics@12` requires TS ≥ 6.
  - Moving from Nest 11 to 12 uses `nx migrate latest --include=all`, because the Nest 12 migration is optional.
  - The documented way to use Nest CLI plugins (for example `@nestjs/swagger/plugin`) is the `transformers` option of `NxWebpackPlugin`, in a CommonJS `require()` webpack config.
  - Install with `nx add @nx/nest`, and keep `@nx/*` versions in sync with `nx`.
  - "Any commands that can be used with the Nest CLI can also be used with the `nx` command" (generators, with `--project`).
- Context7's copy of the same Nest page still said NestJS `^10 || ^11` and "23.x (current)", so indexed docs lag. — [Context7 /websites/nx_dev → nx.dev Nest intro](https://nx.dev/docs/technologies/node/nest/introduction)
- **PR #36937 "feat(node): support NestJS 12"**, merged 2026-11-04 and shipped in 24.1.0:
  - Before it, `@nx/nest@23.2.0` failed with `ERESOLVE` (peer `@nestjs/common >=10 <12`), and the generated `package.json` mixed `@nestjs/core ^12` with `@nestjs/platform-express ^11`.
  - The PR moves the peer range to `>=10 <13`. It explicitly "only unblocks installation": `migrations.json` gains no v12 entry. NestJS 12 had been `latest` on npm since 2026-08-27.
  - — [nrwl/nx PR #36937](https://github.com/nrwl/nx/pull/36937); [24.1.0 release notes](https://github.com/nrwl/nx/releases)
- **Issue #36913 (OPEN, 2026-09-03)** "The @nx/nest:application generator hardcodes webpack and cannot follow NestJS 12":
  - `bundler: 'webpack'` is a literal in `normalize-options.ts`, and the schema has `additionalProperties: false`, so `--bundler=esbuild` is rejected.
  - The reporter states that Nest 12 deprecates its webpack compiler in favour of Rspack and drops webpack for ESM projects.
  - A maintainer (AgentEnder) confirmed the facts and is tracking it as an enhancement.
  - — [nrwl/nx #36913](https://github.com/nrwl/nx/issues/36913)
- **Issue #33993 (OPEN)** "can't run nestjs project if it's using esm":
  - A comment on Nx 23.2.0 says the generated `webpack.config.js` uses `require()`. Under `"type": "module"` the project graph fails with "require is not defined in ES module scope".
  - The same comment says esbuild "emits no `design:paramtypes`, so a Nest app built with it boots and then answers 500", while rspack/SWC works.
  - — [nrwl/nx #33993](https://github.com/nrwl/nx/issues/33993)
- **Issue/discussion #35503 (OPEN, 2026-04-30)** "Exploring a modern Nx-native NestJS v12 plugin aligned with Nest CLI and Project Crystal". It proposes "Nest owns framework generation". The latest community comment asks whether priority is "still low after nearly two months since nest 12.0 release". — [nrwl/nx #35503](https://github.com/nrwl/nx/issues/35503)
- **Other Nest-in-Nx issues:**
  - #35783 (OPEN, 2026-05): "Newly generated nestjs application does not fail build with type errors".
  - #36389 (2026-07): "Nest projects cannot be migrated"; a fresh Nest app prints the `@nx/webpack:webpack` deprecation warning.
  - #32551 (2025-08, closed as stale): the Swagger CLI plugin fails in a TS-workspace Nest app with "TypeScript emitted no output".
  - #38025 / #37886 (OPEN, Nov 2026): the webpack `generatePackageJson` omits `tslib`.
  - — [nrwl/nx issue search](https://github.com/nrwl/nx/issues/35783), [#36389](https://github.com/nrwl/nx/issues/36389), [#32551](https://github.com/nrwl/nx/issues/32551), [#38025](https://github.com/nrwl/nx/issues/38025), [#37886](https://github.com/nrwl/nx/issues/37886)
- **@nx/node in Nx 24:**
  - New Node.js apps build with `tsc`, or with the new `@nx/rolldown` plugin if the workspace uses TS path aliases.
  - `nx serve` runs TS source directly with `node --watch` (needs Node ≥ 22.18).
  - The new `@nx/js/node` plugin infers a task from a file with a shebang and an `@nx-target-name` comment.
  - Scaffold with `nx g @nx/node:app apps/api`.
  - The blog does not mention NestJS.
  - — [Nx 24 blog](https://nx.dev/blog/nx-24-release)
- **@nx/vitest** (new in Nx 22.1, 2025-11-19):
  - It infers a `test` target for any dir with a `vitest.config.*` (or `vite.config.*` with `test`) *plus* a `package.json`/`project.json`. "A root Vitest workspace configuration that only orchestrates child projects is not registered as its own project".
  - Options: `testTargetName`, `ciTargetName` (atomized per-file CI tasks), `testMode: watch|run` (default `watch`), `discoverTestFiles`.
  - A config with `test.projects` makes Nx boot Vitest to enumerate files.
  - Cached outputs come from the coverage config. A `reportsDirectory` outside the workspace makes atomized tasks uncached.
  - — [Nx: Vitest introduction](https://nx.dev/docs/technologies/test-tools/vitest/introduction); [Nx changelog](https://nx.dev/changelog)
- Nx 24.0 removed the `@nx/vitest` `test` executor in favour of inferred tasks. 24.1.0 made "eslint and vitest inferred targets run from the workspace root" and added `@nx-depends-on` in atomized test files. 22.6 made Vitest `reportsDirectory` resolve relative to the workspace root (breaking). — [Nx 24 blog](https://nx.dev/blog/nx-24-release); [24.1.0 release notes](https://github.com/nrwl/nx/releases); [Nx changelog](https://nx.dev/changelog)
- **Lint:**
  - The `@nx/oxlint` plugin arrived in Nx 23.2 (2026-09-02). It infers a cacheable lint task per project and provides Nx's `enforce-module-boundaries` rule via the JS plugin `@nx/oxlint/boundaries-plugin`.
  - Batched Oxlint runs arrived in 23.3. One Oxlint process for `run-many -t lint` cut a 50-lib run from 16.5 s to 3.0 s.
  - Oxfmt support comes through `nx format` / `nx g @nx/js:init --formatter=oxfmt`.
  - 24.1 defaults new workspaces to ESLint 10, and 23.1 dropped ESLint 8.
  - — [Nx changelog](https://nx.dev/changelog); [Nx 24 blog](https://nx.dev/blog/nx-24-release)

### Inferences
- With the template already on oxlint and Vitest, the Nx plugins that map most directly are `@nx/oxlint`, `@nx/vitest` and `@nx/js/typescript` (typecheck). `@nx/nest` / `@nx/webpack` would *replace* `nest build` with webpack, which runs against Nest 12's own direction (Rspack/SWC; ESM drops webpack) and against the open ESM bugs. A pragmatic Nx setup would keep `nest build` / `nest start` as package.json-script targets (inferred automatically by Nx) and set cache `inputs`/`outputs` in `targetDefaults`.
- The three Vitest projects (unit/int/e2e) in one root `vitest.config.ts` won't map one-to-one to `@nx/vitest` targets. The plugin infers one `test` target per config dir and runs `vitest` / `vitest run`. The int/e2e runs that need Testcontainers would need explicit targets (for example `test:int` scripts) with `cache` decisions. Testcontainers tests are environment-dependent, so caching them is debatable.

### Gaps
- No official statement that `@nx/nest` will gain an rspack/SWC or `nest build` (Nest CLI) based build. #36913 and #35503 are still open.
- No Nx doc page specifically on running a `"type": "module"` NestJS 12 app with `@nx/nest`. ESM viability with the current generator relies on issue reports, not docs.
- Whether `@nx/oxlint` supports type-aware linting (`oxlint --type-aware` with `oxlint-tsgolint`) as the template uses it was not confirmed.

## 3. Module boundaries (tags) vs dependency-cruiser; `nx affected`; caching config

### Takeaway
`@nx/enforce-module-boundaries` enforces rules *between Nx projects*: `depConstraints` on project tags, `bannedExternalImports`, and `banTransitiveDependencies`. It is available for both ESLint and, since 23.2, Oxlint. dependency-cruiser's current rules work *inside* one project (feature folders under `src/`), so the two complement each other and neither replaces the other. Since Nx 24, `nx affected` is task-based by default for new workspaces. Caching is configured through `namedInputs` (`default`, `production`, `sharedGlobals`) and `targetDefaults` (`cache`, `inputs`, `outputs`, `dependsOn`, plus a new array form with plugin filters).

### Cited Findings
- Oxlint config for boundaries:
  ```json
  { "jsPlugins": ["@nx/oxlint/boundaries-plugin"],
    "rules": { "@nx/enforce-module-boundaries": ["error", { "allow": [], "depConstraints": [
      { "sourceTag": "scope:shared", "onlyDependOnLibsWithTags": ["scope:shared"] }, ... ] }] } }
  ```
  — [Nx: Enforce module boundaries](https://nx.dev/docs/features/enforce-module-boundaries)
- Multi-dimension tags (`scope:*`, `type:app|feature|ui|util`) and `allSourceTags` (AND) are supported. `bannedExternalImports` can, for example, stop `frontend`-tagged projects from importing `@nestjs/common`. — [Nx guide: tag multiple dimensions](https://nx.dev/docs/guides/enforce-module-boundaries/tag-multiple-dimensions); [Nx guide: ban external imports](https://nx.dev/docs/guides/enforce-module-boundaries/ban-external-imports)
- `depConstraints` "must include `sourceTag` or `allSourceTags`". The constraints are combined with AND for a source project. — [Nx KB: enforce-module-boundaries](https://nx.dev/docs/kb/enforce-module-boundaries)
- Recent fix: `banTransitiveDependencies` reported packages whose `exports` omit `package.json` as unresolvable on Linux/macOS (#37488, closed 2026-10). — [nrwl/nx #37488](https://github.com/nrwl/nx/issues/37488)
- 24.1.0 adds `@nx/directive-checks` to lint Nx file directives. — [24.1.0 release notes](https://github.com/nrwl/nx/releases)
- **Affected:**
  - Task-based affected arrived opt-in in 23.3 (`NX_LEGACY_AFFECTED=false`) and became the default for new workspaces in 24.0. Upgraded workspaces get `affected.legacy: true` until it is removed.
  - A spec-only change reruns `test` but not `build`.
  - `nx affected -t build --explain` shows why a task was selected.
  - — [Nx 24 blog](https://nx.dev/blog/nx-24-release); [Nx changelog](https://nx.dev/changelog); [Nx env vars](https://nx.dev/docs/reference/environment-variables)
- Known affected pitfall: in `@nx/vite`, deleting a nested `vitest.config.ts` makes `nx affected` return every project (#37962, OPEN 2026-11). — [nrwl/nx #37962](https://github.com/nrwl/nx/issues/37962)
- **Caching config:**
  - `namedInputs` example: `"default": ["{projectRoot}/**/*", "sharedGlobals"]`, `"production": ["default", "!{projectRoot}/**/?(*.)+(spec|test).ts", ...]`.
  - Build-type plugins use `["production", "^production"]`. Test plugins use `["default", "^production"]`.
  - Target-level `inputs` replace those from `targetDefaults` unless the `"..."` spread token is used. Without the spread, custom inputs drop inferred `externalDependencies` and every package change invalidates the task.
  - `targetDefaults` can be an array with `filter: { "plugin": "@nx/vitest" }`, available since 23.1.
  - — [Nx KB: configure inputs](https://nx.dev/docs/kb/configure-inputs); [Nx: nx.json reference](https://nx.dev/docs/reference/nx-json); [Nx KB: convert to inferred](https://nx.dev/docs/kb/convert-to-inferred)
- Nx 24 breaking change: "`cache` is no longer read from target-name keys in `targetDefaults`". — [Nx 24 blog](https://nx.dev/blog/nx-24-release)
- Nx 22.6 added task sandboxing, which flags undeclared file reads and writes. 22.7 shares the cache across git worktrees. — [Nx changelog](https://nx.dev/changelog)

### Inferences
- Keep dependency-cruiser for the intra-app feature rules (`src/<feature>` only importing what another feature exports) and add Nx tags for app/lib-level rules (`type:app` → `type:lib`, frontend may not import `@nestjs/*`). Moving the intra-app rules into Nx would require splitting every feature into its own Nx library, which conflicts with the template's "one module per feature in `src/`" design and its YAGNI rule.
- The 24.0 change ("`cache` no longer read from target-name keys in `targetDefaults`") contradicts the KB example in §1, which still shows `targetDefaults.build.cache: true`. Some docs pages may lag, so check `nx show target` after config changes.

### Gaps
- No official guidance on combining dependency-cruiser with Nx. The complementary role above is my inference.

## 4. Docker and GitHub Actions CI: pruned lockfile, docker plugin, affected, nx-set-shas, Nx Cloud, DTE, self-hosted cache, pricing

### Takeaway
For Docker, current Nx guidance is a `prune` flow (`@nx/js:prune-lockfile` plus `@nx/js:copy-workspace-modules`) that writes a minimal `package.json` and lockfile into the build output, plus an optional `@nx/docker` plugin that infers `docker:build`/`docker:run`. The webpack `generatePackageJson` path still exists but has open bugs. For CI, Nx's documented GitHub Actions setup is checkout with `fetch-depth: 0`, `npm ci`, `nrwl/nx-set-shas@v5`, then `npx nx affected -t lint test build`, with Nx Cloud workers optional.

Self-hosted remote caching has changed sharply:
- Powerpack's bucket caches were made free in March 2025.
- They were deprecated on 2026-05-21 because of CREEP (CVE-2025-36852), and Nx says the flaw can't be patched.
- The self-hosted HTTP cache had a zip-slip RCE (CVE-2026-71476), fixed in 22.7.7 and 23.0.2.

Nx now recommends Nx Cloud, or no remote cache at all. The Nx Cloud Hobby plan is free: 50K credits/month, 5 contributors, 10 concurrent CI connections, and features switch off when credits run out.

### Cited Findings
- **Pruning:**
  - `build` → `prune-lockfile` (`@nx/js:prune-lockfile`, which reads the project `package.json` and writes a minimal `package.json` plus a pruned lockfile) → `copy-workspace-modules` (`@nx/js:copy-workspace-modules`, which copies `workspace:*` libs into `dist/workspace_modules` and rewrites refs to `file:`) → `prune` (`nx:noop`).
  - The doc gives example `project.json` targets with `"outputs": ["{workspaceRoot}/apps/my-app/dist/package.json", "{workspaceRoot}/apps/my-app/dist/package-lock.json"]`.
  - — [Nx KB: Deploying Node projects](https://nx.dev/docs/kb/deploying-node-projects)
- `NxAppWebpackPlugin` options include `generatePackageJson` ("Useful for Node applications") and `runtimeDependencies` ("Useful for Docker installs", only with `generatePackageJson`). — [Nx KB: webpack plugins](https://nx.dev/docs/kb/webpack-plugins)
- Open or recent bugs:
  - #38025 / #37886: `generatePackageJson` omits `tslib`.
  - #37930 (OPEN): `prune-lockfile` omits peerDependencies of copied workspace modules (pnpm 11/12).
  - #37650 (closed): `generatePackageJson` stripped valid nested npm overrides.
  - — [#38025](https://github.com/nrwl/nx/issues/38025), [#37886](https://github.com/nrwl/nx/issues/37886), [#37930](https://github.com/nrwl/nx/issues/37930), [#37650](https://github.com/nrwl/nx/issues/37650)
- **`@nx/docker`** (`nx add @nx/docker`) infers `docker:build`, `docker:run` and `nx-release-publish` for any project with a `Dockerfile`. Target names can be configured in the plugin options. The Nest page also points to the `@nx/node:setup-docker` generator. — [Nx: Docker introduction](https://nx.dev/docs/technologies/build-tools/docker/introduction); [Nx KB: release Docker images](https://nx.dev/docs/kb/release-docker-images); [Nest docs source](https://github.com/nrwl/nx/blob/master/astro-docs/src/content/docs/technologies/node/nest/introduction.mdoc)
- A clean-workspace Nest Dockerfile failure was reported in 2025 (#32548, closed). — [nrwl/nx #32548](https://github.com/nrwl/nx/issues/32548)
- **GitHub Actions (no Nx Cloud needed for affected):**
  - Steps: `actions/checkout@v7` with `fetch-depth: 0` and `filter: tree:0`; `actions/setup-node@v6` with `cache: npm`; `npm ci`; `nrwl/nx-set-shas@v5`; `npx nx affected -t lint test build`.
  - `nx-set-shas` "find[s] the last successful workflow run on main and set[s] NX_BASE and NX_HEAD".
  - It needs `permissions: actions: read`.
  - — [Nx: Affected](https://nx.dev/docs/features/ci-features/affected); [Nx: Set up CI](https://nx.dev/docs/getting-started/setup-ci)
- `npx nx generate ci-workflow --ci=github` generates `.github/workflows/ci.yml` and `.nx/pipelines/ci.yaml`. The latter holds the worker templates, for example `workers: 3 linux-medium-js`. — [Nx KB: Adding to existing project](https://nx.dev/docs/kb/adding-to-existing-project)
- **Distribution:**
  - With Nx Cloud, `npx nx-cloud start-workers` provisions workers. Nx 24 renamed "Nx Agents" to "workers"; the old names still work with a warning.
  - "Bring your own compute" uses `NX_CLOUD_DISTRIBUTED_EXECUTION: true`, `nx-cloud start-ci-run --distribute-on=manual`, and a matrix of GitHub runners running `npx nx-cloud start-worker`, plus `npx nx fix-ci` for self-healing.
  - — [Nx KB: Bring your own compute](https://nx.dev/docs/kb/bring-your-own-compute); [Nx 24 blog](https://nx.dev/blog/nx-24-release)
- Nx 24.1.0 adds "Nx Cloud CI as a ci-workflow provider". Nx Cloud CI, which runs the whole pipeline on Nx Cloud workers, entered private beta on 2026-11-12. — [24.1.0 release notes](https://github.com/nrwl/nx/releases); [Nx changelog](https://nx.dev/changelog)
- Open issue #37867: "No way to disable the Nx Run Report in the GitHub Actions job summary". — [nrwl/nx #37867](https://github.com/nrwl/nx/issues/37867)
- **Pricing:**
  - Hobby is free: "50,000 credits per month, 5 contributors, and 10 concurrent CI connections, with no credit card".
  - On Hobby, "Nx Cloud features turn off once the monthly credits are gone and turn back on at the next reset".
  - Team is from $29/month with $29 of credit included, then $5.50 per 10,000 credits.
  - The CI Plan (beta) is from $99/month, and $0 during the beta.
  - Nx Cloud is free for qualifying OSS orgs.
  - "Task running, the project graph, local caching, `nx affected`, generators, and migrations all work without an Nx Cloud account."
  - — [Nx: CI features FAQ](https://nx.dev/docs/features/ci-features); [Nx pricing](https://nx.dev/pricing)
- Credit costs: each Nx Cloud-connected CI run costs 500 credits ($0.275). A Linux medium worker costs 10 credits/min ($0.0055). — [Nx KB: GitHub Actions pricing](https://nx.dev/docs/kb/github-actions-pricing)
- Enterprise includes single-tenant or on-prem deployment and flaky task tracking. — [Nx pricing](https://nx.dev/pricing)
- **Self-hosted cache history:**
  - The "Evolving Nx" post was updated on 2025-03-31 to say self-hosted caching is "now free for everyone". It was previously part of the paid Powerpack.
  - The official packages (`@nx/s3-cache`, `@nx/gcs-cache`, `@nx/azure-cache`, `@nx/shared-fs-cache`) needed a free, auto-provisioned activation key. npm lists their license as "Commercial".
  - — [Nx blog: Evolving Nx (20.nx.dev)](https://20.nx.dev/blog/evolving-nx); [Nx Powerpack page](https://nx.dev/nx-enterprise/powerpack); [npm @nx/s3-cache](https://npmjs.com/package/@nx/s3-cache)
  - These come via search snippets and older-version pages; treat them as historical.
- **Deprecated 2026-05-21:**
  - The same four packages are deprecated over CREEP (CVE-2025-36852): "The flaw is in their design and cannot be patched". One read/write credential is shared, and nothing records which branch produced an artifact.
  - Recommendation: use Nx Cloud, or "disable remote cache", or build your own server to the Nx remote-cache OpenAPI spec (it must return 409 for existing keys) and own the CREEP threat model.
  - — [Nx: Deprecated self-hosted cache packages](https://nx.dev/docs/reference/deprecated/self-hosted-cache-packages); [Nx blog: CREEP](https://nx.dev/blog/cve-2025-36852-critical-cache-poisoning-vulnerability-creep)
- **CVE-2026-71476 (zip-slip):**
  - The self-hosted HTTP remote cache extracted artifacts without constraining paths, so a malicious or MITM cache server could write files anywhere, leading to RCE.
  - Affected range: 20.8.0 up to 22.7.7 and 23.0.2, which contain the fix.
  - The local cache and Nx Cloud are not affected.
  - — [GitLab advisory](https://advisories.gitlab.com/npm/nx/CVE-2026-71476/); [Red Hat bugzilla](https://bugzilla.redhat.com/show_bug.cgi?id=2512268) (advisory dated 2026-08-06, per search summary)
- `NX_SELF_HOSTED_REMOTE_CACHE_SERVER` is still documented as the URL for "your own remote cache server". `NX_NO_CLOUD=true` disables Nx Cloud for a run. — [Nx env vars](https://nx.dev/docs/reference/environment-variables)

### Inferences
- For a GitHub template repo, the zero-cost, zero-account path is: local cache plus `nx affected` with `nrwl/nx-set-shas`, and optionally `actions/cache` on `.nx/cache`. Note that Nx's CREEP reasoning arguably applies to any shared writable cache, including that one; Nx's docs don't address `actions/cache` directly. Nx Cloud adds remote cache, workers and self-healing, but needs an account and token per project created from the template, and the Hobby cap of 5 contributors applies.
- The template's current docs-only `paths-ignore` filter could be replaced by `nx affected`, since docs aren't project inputs if `namedInputs` exclude them. The simpler path filter still saves runner time, though.
- The template's multi-stage Dockerfile could stay on `nest build` + `npm ci --omit=dev`. In a workspaces monorepo, however, the root lockfile contains frontend dependencies, so the Nx `prune-lockfile` flow (or `npm ci --workspace`) becomes useful.

### Gaps
- Exact Hobby plan feature matrix (for example whether self-healing CI is included on Hobby) was not rendered on the pricing page.
- No first-party statement found on caching `.nx/cache` with `actions/cache` in 2026.

## 5. Nx AI features: MCP server, `nx configure-ai-agents`, AGENTS.md/CLAUDE.md, Nx Console, Self-Healing CI

### Takeaway
`npx nx configure-ai-agents` sets up the Nx MCP server, Nx agent skills (installed as a Claude Code plugin) and sandbox allowances. Up to 24.1.x it also writes an Nx block into AGENTS.md and CLAUDE.md. That stops in 24.2 (beta), which removes the block. The MCP server now defaults to a "minimal" mode focused on running tasks and Nx Cloud. Most features work locally. The `ci_*` and `update_self_healing_fix` MCP tools, the CI monitor skill and Self-Healing CI require Nx Cloud.

### Cited Findings
- **`npx nx configure-ai-agents` writes:**
  - Agent rules files (`AGENTS.md`, `CLAUDE.md`, ...).
  - MCP server config.
  - Agent skills for workspace exploration, generation and task execution. For Claude Code, the skills are installed through a plugin; other agents get them copied in.
  - Skills only: `npx skills add nrwl/nx-ai-agents-config`.
  - Agents can also discover the skills at nx.dev `.well-known/agent-skills/index.json`.
  - — [Nx: AI setup](https://nx.dev/docs/getting-started/ai-setup)
- **PR #37846, merged 2026-11-27, shipped in 24.2.0-beta.0:**
  - `configure-ai-agents` "no longer writes to `AGENTS.md`, `CLAUDE.md` or `GEMINI.md`".
  - It removes previously written blocks (between `<!-- nx configuration start-->` and `<!-- nx configuration end-->`) and deletes a file that held only the block. A block containing only `@AGENTS.md` is replaced by that line.
  - `nx init` and `create-nx-workspace` share the generator, so they stop writing rules files too. The migration is `24-1-0-remove-nx-rules-from-agent-files`.
  - `configure-ai-agents` runs the `latest` nx from npm when the local version differs.
  - — [nrwl/nx PR #37846](https://github.com/nrwl/nx/pull/37846); [24.2.0-beta.0 release](https://github.com/nrwl/nx/releases)
- 24.2.0-beta.2: "`configure-ai-agents` install[s] the Nx agent plugins". 24.1.1 reads agent skills from the nx and nx-cloud plugins. — [nrwl/nx releases](https://github.com/nrwl/nx/releases)
- Nx 24: `configure-ai-agents` "writes the allowances coding agents need to run Nx in sandboxes". When an agent is detected, Nx prints summary output: task counts and failure log paths instead of full logs, for example 205 KB → 3 KB. `--output-style=summary` became the default under agents in 23.3. — [Nx 24 blog](https://nx.dev/blog/nx-24-release); [Nx changelog](https://nx.dev/changelog)
- **Agentic `nx migrate`** (23.0, 2026-06-16): AI-assisted multi-major upgrades. In 24.0, `nx migrate --run-migrations` inside an agent runs each migration as a resumable step. Copilot CLI support came in 24.1.0, OpenCode 2.x in 24.1.1, and Antigravity in 24.2-beta. — [Nx changelog](https://nx.dev/changelog); [nrwl/nx releases](https://github.com/nrwl/nx/releases)
- **Nx MCP:**
  - Run with `npx nx mcp` (Nx ≥ 21.4); older versions use `npx nx-mcp@latest`.
  - Claude Code: `.mcp.json` with `{"servers":{"nx-mcp":{"type":"stdio","command":"npx","args":["nx","mcp"]}}}`, or `claude mcp add nx-mcp npx nx mcp`.
  - Tools: `nx_docs`, running-task tools, `nx_visualize_graph` (needs an IDE with Nx Console), and the Nx Cloud tools `ci_information`, `ci_task_output` and `update_self_healing_fix`, which need a workspace connected to Nx Cloud.
  - "Minimal mode is now the default". Workspace and generator tools are hidden (skills cover them) and come back with `--no-minimal`.
  - Claude Code's sandbox blocking Unix sockets can break Nx.
  - Nx Console (VS Code, Cursor, JetBrains) auto-configures the MCP server.
  - — [Nx: Nx MCP reference](https://nx.dev/docs/reference/nx-mcp)
- **Self-Healing CI:**
  - An Nx Cloud feature. It needs an Nx Cloud workspace with a VCS integration (GitHub, GitLab, Azure DevOps or Bitbucket). With your own CI, add `npx nx fix-ci` with `if: always()`. Enable it in workspace settings and enable AI features for the org.
  - Fixes are never generated for `main`/`master`/`trunk`/`dev`/`stable`/`canary`. Auto-apply happens only for configured patterns with high confidence and a verified fix.
  - `.nx/SELF_HEALING.md` gives project-specific instructions. If a `CLAUDE.md` exists too, both are read and `SELF_HEALING.md` wins on conflicts.
  - — [Nx: Self-Healing CI](https://nx.dev/docs/features/ci-features/self-healing-ci)
- The Nx Cloud changelog says Self-Healing CI "runs on Claude Sonnet 5.5" as of 2026-10-22. A "bring your own AI API key" guide is linked from the docs. — [Nx changelog](https://nx.dev/changelog); [Nx: Self-Healing CI](https://nx.dev/docs/features/ci-features/self-healing-ci)
- Nx Console has its own telemetry, separate from the CLI: VS Code `telemetry.telemetryLevel`, or a JetBrains settings checkbox. — [Nx: telemetry](https://nx.dev/docs/reference/telemetry) (via search summary); [Nx KB: console telemetry](https://nx.dev/docs/kb/console-telemetry)

### Inferences
- The template's AGENTS.md / CLAUDE.md (`@AGENTS.md`) / `.claude/skills` setup is compatible with Nx ≥ 24.2, which no longer injects blocks into rules files. On 24.1.x, `nx init --aiAgents` / `configure-ai-agents` would add an Nx block to both files. That conflicts with the template's rule that AGENTS.md only changes when the workflow changes, so run it deliberately or wait for 24.2 stable.
- Nx skills or plugins would add a second set of authoritative sources alongside the NestJS skills. The template's source-priority rule (Nest skills > Context7 > web) would need an explicit place for Nx's skills.

### Gaps
- Whether Self-Healing CI is available on the free Hobby plan, and its credit cost per fix, were not stated on the pages read.

## 6. Maintenance, release cadence, migration burden, telemetry, licensing, pitfalls

### Takeaway
Nx is very actively maintained: majors every ~6 months (April/October), frequent minors and patches, three supported majors (24 current, 23 and 22 LTS), 18 months of total support per major, and deprecations removed after one major. `nx migrate` automates most upgrades, but every major removes APIs; Nx 24 removed 35 executors and changed `targetDefaults` and `.env` semantics. Core is MIT, and conformance/owners became MIT in 24.1. Telemetry is prompt-based, off in CI unless `analytics: true`, and disabled with `"analytics": false` in `nx.json`. The main NestJS pitfall is lagging Nest support (Nest 12 landed about 3 months after its release) and webpack-centric generation.

### Cited Findings
- **Release policy:**
  - Majors come "about twice a year, typically around April and October". `nx` and all `@nx/*` are "released together in lockstep".
  - The previous major gets 12 months of LTS, and each major gets 18 months of total support.
  - Deprecated APIs keep working for one full major, then are removed.
  - Migrations run via `nx migrate`.
  - Supported now: v24 (Current, 2026-10-21), v23 (LTS, 2026-06-16), v22 (LTS, 2025-10-22).
  - — [Nx: Releases & support policy](https://nx.dev/docs/reference/releases)
- Cadence evidence: 22.0 → 22.7 ran from Oct 2025 to Apr 2026 (7 minors), 23.0 → 23.3 from Jun to Oct 2026, 24.0 shipped 2026-10-21, 24.1 on 2026-11-26 and 24.1.1 on 2026-12-03, with 24.2 betas weekly. — [Nx changelog](https://nx.dev/changelog); [nrwl/nx releases](https://github.com/nrwl/nx/releases)
- Upgrade command: `npx nx migrate latest`, then `npx nx migrate --run-migrations`. — [Nx 24 blog](https://nx.dev/blog/nx-24-release)
- **Nx 24 breaking changes:**
  - Task graph format change.
  - 35 deprecated executors removed.
  - `composePlugins`/`withNx` removed.
  - `nx:run-commands` in direct mode reads each project's `.env`, not the root `.env` ("An API's `PORT` may resolve differently").
  - `addPlugin` removed.
  - `cache` no longer read from target-name keys in `targetDefaults`.
  - Module Federation removed, `@nx/remix` deprecated.
  - — [Nx 24 blog](https://nx.dev/blog/nx-24-release)
- 23.0 removed long-deprecated generators and executors. 23.1 dropped ESLint 8 and Angular 19. — [Nx changelog](https://nx.dev/changelog)
- Node.js: Nx 21.0 dropped Node < 20.19.0. No general minimum is stated for Nx 22–24; `nx serve` running TS directly needs Node ≥ 22.18. The `nx` 24.1.1 `package.json` declares `"license": "MIT"` (no `engines` field found by grep). — [Nx changelog](https://nx.dev/changelog); [Nx 24 blog](https://nx.dev/blog/nx-24-release); [nrwl/nx packages/nx/package.json @24.1.1](https://github.com/nrwl/nx/blob/24.1.1/packages/nx/package.json)
- Licensing: "`@nx/conformance` and `@nx/owners` are free and open source (MIT) and no longer need a license key or Nx Cloud" (24.1). Nx Cloud Enterprise still provides organization-wide rules. — [Nx changelog](https://nx.dev/changelog)
- **Telemetry:**
  - Collected: commands, durations, task and cache counts, OS/arch/Node/package manager/Nx versions, CI flag, and whether Nx Cloud is connected.
  - Not collected: env vars, file paths, contents, logs or git remotes.
  - Nx prompts on the first interactive run, and declining disables it for the workspace. In CI it runs only if `analytics: true`.
  - Opt out with `{"analytics": false}` in `nx.json`.
  - — [Nx: Telemetry](https://nx.dev/docs/reference/telemetry)
- **Pitfalls from issues (2025–2026):**
  - Nest 12 support gap: Nest 12 was `latest` from 2026-08-27, and Nx support arrived 2026-11-26 (#36936 → #36937).
  - The webpack-only Nest generator (#36913, open).
  - ESM Nest apps fail (#33993, open).
  - Generated Nest app doesn't fail the build on type errors (#35783, open).
  - Swagger CLI plugin breaks in a TS-references workspace (#32551).
  - `nx migrate` leaves `@nx/devkit` behind in a pnpm catalog (#38090, open).
  - An Nx Cloud client install in one checkout deletes the bundle used by another (#38024, closed).
  - — [#36936](https://github.com/nrwl/nx/issues/36936), [#36937](https://github.com/nrwl/nx/pull/36937), [#36913](https://github.com/nrwl/nx/issues/36913), [#33993](https://github.com/nrwl/nx/issues/33993), [#35783](https://github.com/nrwl/nx/issues/35783), [#32551](https://github.com/nrwl/nx/issues/32551), [#38090](https://github.com/nrwl/nx/issues/38090), [#38024](https://github.com/nrwl/nx/issues/38024)
- Older ESM issues: #11335 (`ERR_REQUIRE_ESM` with ESM-only deps in Nest + Nx serve) and #18801 (`@nx/js:tsc` emitting CJS under Node16, open). These are pre-2025 and possibly outdated. — [#11335](https://github.com/nrwl/nx/issues/11335), [#18801](https://github.com/nrwl/nx/issues/18801)

### Inferences
- Migration burden for a template: every project created from the template inherits the Nx version at creation time. Each one then faces a major roughly every 6 months, with real breaking changes, plus a 12-month LTS window for the previous major. `nx migrate` (now agent-assisted) eases this, but it adds a recurring maintenance item beyond NestJS's own upgrades.
- Given the lag in Nest support and the webpack-centric generator, using Nx mainly as a task runner and cache (`nx init`, inferred package.json-script targets, `@nx/js/typescript`, `@nx/vitest`, `@nx/oxlint`, `nx affected`) while keeping the Nest CLI for builds is the lower-risk adoption path. That path still means following Nx majors.

### Gaps
- No official Nx statement on the timeline for a Nest-CLI- or rspack-based `@nx/nest` build. #35503 has no maintainer commitment in the comments read.
- No Node.js support matrix per Nx version was found on the releases page. Whether Node 26 is officially supported by Nx 24 is unconfirmed, though nothing found suggests it isn't.
