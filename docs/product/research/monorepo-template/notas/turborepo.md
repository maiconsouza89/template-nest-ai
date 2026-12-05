# Turborepo (linha 2.x, dez/2026) para converter o template NestJS em monorepo (API + frontend)

Researched on 2026-12-05. Main sources: turborepo.dev docs (the "Add to an existing repository" page shows `lastUpdated: 2026-12-03`), the vercel/turborepo GitHub repo (releases, examples/, issues, read with `gh api`), and the official release blog. Unless a finding says otherwise, it reflects turbo 2.11.x, the current stable line. Latest stable is **v2.11.13 (2026-11-18)**, and 2.11.14 canaries were being published up to 2026-12-04 ([releases](https://github.com/vercel/turborepo/releases)).

Read-only context from the template, `package.json` in this repo: `"type": "module"`, `engines.node >=26`, **no `packageManager` and no `devEngines`**. `lint` is a chain of `oxlint --type-aware src/ test/`, `tsc --noEmit`, `depcruise src test` and `prettier --check .`. Vitest has `unit`, `int` and `e2e` projects. There are also `db:generate`/`db:migrate` (drizzle-kit) and `nest build`.

---

## 1. Official migration steps, requirements, and package manager support

### Takeaway
The official migration has six steps: install `turbo` as a root devDependency, create `turbo.json`, add `.turbo` to `.gitignore`, declare the package manager (preferably `devEngines.packageManager`), declare `workspaces` (`apps/*`, `packages/*`), and run `turbo build check-types`. npm is officially **Stable** (npm 8+). The docs recommend no package manager, but almost every example uses pnpm, including the NestJS one. Only `with-npm` uses npm.

### Cited Findings
- The steps are: (1) install turbo (`npm install turbo --save-dev` for npm, or globally with `curl -fsSL https://turborepo.dev/install | sh`); (2) create root `turbo.json` with `$schema: https://turborepo.dev/schema.json`; (3) add `.turbo` to `.gitignore`; (4) declare the package manager in root `package.json`; (5) for multi-package repos only, add `"workspaces": ["apps/*", "packages/*"]` (npm/yarn/bun/nub) or `pnpm-workspace.yaml`; (6) run `turbo build check-types` and confirm `FULL TURBO` on the second run. The page is dated 2026-12-03 — [Add to an existing repository](https://turborepo.dev/docs/getting-started/add-to-existing-repository)
- Preferred declaration form: `"devEngines": { "packageManager": { "name": "...", "version": "..." } }`. The legacy top-level `packageManager` field is still supported, and `dangerouslyDisablePackageManagerCheck` exists as an escape hatch during migration — [Add to an existing repository](https://turborepo.dev/docs/getting-started/add-to-existing-repository); [configuration reference](https://turborepo.dev/docs/reference/configuration)
- For a single-package repo no preparation is needed (skip the workspaces step), but "`dev` doesn't provide much value" there — [Add to an existing repository](https://turborepo.dev/docs/getting-started/add-to-existing-repository)
- The docs suggest splitting a `build` script that also does type-checking into `build` and `check-types` (`tsc --noEmit`) so turbo can run them in parallel — [Add to an existing repository](https://turborepo.dev/docs/getting-started/add-to-existing-repository)
- Support policy: pnpm 8+, **npm 8+**, Yarn 1+ (including PnP), Bun 1.2+, nub 0.8+ and aube 2.2+ are **all listed as Stable**. No manager is recommended, and new major versions of package managers "may not be supported immediately". Core `turbo` does not depend on the system Node. `create-turbo`, `turbo-ignore` and `eslint-config-turbo` follow Node Active/Maintenance LTS. Only Git, or no VCS, is supported — [Support policy](https://turborepo.dev/docs/support-policy)
- The official `with-npm` example (turbo 2.11.13) declares **both** `packageManager: "npm@12.2.3"` and `devEngines.packageManager {name: npm, version: 12.2.3}`, with `engines.node >=26.13.1` and `workspaces: ["apps/*","packages/*"]` — [examples/with-npm/package.json](https://github.com/vercel/turborepo/tree/main/examples/with-npm)
- Internal workspace dependencies use `"*"` with npm/yarn and `"workspace:*"` with pnpm/bun/nub/aube — [Internal Packages](https://turborepo.dev/docs/core-concepts/internal-packages)
- Bun moved to Stable in 2.6 (2025-10-28). 2.11 (2026-09-18) added "more package managers" (nub and aube appear in the docs) and "production pruning" — [blog index](https://turborepo.dev/blog)

### Inferences
- The template lacks `packageManager`/`devEngines`, so step 4 is mandatory. Without it turbo warns or fails the package manager check. With npm the migration needs no lockfile change: keep `package-lock.json` and add `workspaces`.
- Every example except `with-npm` uses pnpm, so most community material assumes pnpm. Staying on npm is officially supported but has less coverage in examples.

### Gaps
- I found no official statement ranking npm against pnpm on performance or feature parity in turbo.

---

## 2. turbo.json tasks, repo layout, Internal Packages, TypeScript, ESM

### Takeaway
The recommended layout is `apps/*` plus `packages/*` with `@repo/*` packages. Use `dependsOn: ["^build"]` for builds, a **transit node** (`topo`/`transit`) for `check-types`/`test` so they parallelize while staying sensitive to upstream changes, declare `outputs` only on tasks that produce files, and set `cache:false` + `persistent:true` on dev tasks. TypeScript guidance: **no Project References**, no root tsconfig needed, a shared `@repo/typescript-config` package, `module: NodeNext`, and Node.js subpath imports (`#*`) instead of `paths`.

### Cited Findings
- `dependsOn`: `"^build"` runs `build` in the package's dependencies first, `"lint"` without a prefix runs it in the same package, and `"web#lint": ["utils#build"]` creates an explicit cross-package edge — [configuration reference](https://turborepo.dev/docs/reference/configuration)
- `outputs` has no default. `inputs` defaults to all git-tracked files in the package. Setting `inputs` drops that default unless you include `$TURBO_DEFAULT$`. `$TURBO_ROOT$` makes a glob root-relative (since 2.5). `package.json`, `turbo.json` and the lockfile are always inputs. Advanced inputs: `mode: "jit"` and `mode: "dependencyOutputs"` — [configuration reference](https://turborepo.dev/docs/reference/configuration); [blog 2.5](https://turborepo.dev/blog/turbo-2-5)
- `cache` (default `true`), `persistent` (default `false`; implies `interactive`; other tasks cannot depend on it), `interruptible` (lets `turbo watch` restart a persistent task), `with` ("sidecar" tasks that start together, e.g. `"with": ["api#dev"]`, since 2.5), `outputLogs`, `description` (since 2.8), `tags` — [configuration reference](https://turborepo.dev/docs/reference/configuration); [blog index](https://turborepo.dev/blog)
- Global keys: `globalDependencies`, `globalEnv`, `globalPassThroughEnv`, `envMode` (default `"strict"`), `ui` (`stream` default, or `tui`), `concurrency` (default 10), `cacheDir` (`.turbo/cache`), `cacheMaxAge`/`cacheMaxSize` (local cache eviction, from 2.10), `agentGuidance`, `remoteCache{...}`, `boundaries`, `futureFlags`. `turbo.jsonc` with comments has been accepted since 2.5 — [configuration reference](https://turborepo.dev/docs/reference/configuration); [blog index](https://turborepo.dev/blog)
- Package configurations: a package's `turbo.json` uses `"extends": ["//"]`. Arrays replace the root value unless the first entry is `"$TURBO_EXTENDS$"`. Task-level `extends: false` excludes a task from inheritance. "Composable configuration" arrived in 2.7 (2025-12-19) — [configuration reference](https://turborepo.dev/docs/reference/configuration); [blog index](https://turborepo.dev/blog)
- `futureFlags` (all default false), which preview 3.0 behavior: `affectedUsingTaskInputs`, `watchUsingTaskInputs`, `pruneIncludesGlobalFiles`, `filterUsingTasks`, `strictTaskEntrypointSelection`, `globalConfiguration`, `githubActionsRemoteBaseRefFallback`, `longerSignatureKey`, `hashFilePermissions`, `errorsOnlyShowHash`, `experimentalObservability` — [configuration reference](https://turborepo.dev/docs/reference/configuration)
- Typecheck pattern from the official TS guide: `"check-types": { "dependsOn": ["topo"] }, "topo": { "dependsOn": ["^topo"] }`. This is a transit node, so type checks run in parallel while still being invalidated by upstream source changes. The page does **not** use `^check-types` — [TypeScript guide](https://turborepo.dev/docs/guides/tools/typescript). The add-to-existing page, by contrast, shows `"check-types": { "dependsOn": ["^check-types"] }` — [Add to an existing repository](https://turborepo.dev/docs/getting-started/add-to-existing-repository). The two pages disagree; both work, and the transit node gives more parallelism.
- TS guide quotes: "We don't recommend using TypeScript Project References" (another configuration point and another cache layer, "with little benefit"). "You likely don't need a `tsconfig.json` file in the root." Every package has its own tsconfig extending a shared `base.json` (`strict`, `isolatedModules`, `module: "NodeNext"`). "`tsserver` is not able to use different TypeScript versions for different packages", so keep a single TS version. `paths` "can cause failed compilation when using Just-in-Time Packages"; use Node.js subpath imports instead (`"imports": {"#*": "./src/*"}` for JIT, `"./dist/*"` for compiled packages, with `.js` extensions) — [TypeScript guide](https://turborepo.dev/docs/guides/tools/typescript)
- Internal Packages come in three strategies. **Just-in-Time**: `exports` points at the `.ts` source and there is no build. The consumer must transpile TS, `paths` is unsupported (use subpath imports, TS 5.4+), and "Turborepo cannot cache a build for a Just-in-Time Package". **Compiled**: `exports` with `"types": "./src/x.ts"` and `"default": "./dist/x.js"` plus `"build": "tsc"`, cacheable through `outputs`; the docs recommend `tsc` over bundlers. **Publishable**: the strictest kind, with changesets recommended. All examples use the `@repo/` namespace — [Internal Packages](https://turborepo.dev/docs/core-concepts/internal-packages); [TypeScript guide](https://turborepo.dev/docs/guides/tools/typescript)
- The ESM guidance is minimal: `module: NodeNext` and `.js` extensions in imports for compiled packages. The TS page has **no** ESM section and no `moduleResolution` recommendation — [TypeScript guide](https://turborepo.dev/docs/guides/tools/typescript)
- Since 2.9 (2026-03-25), circular dependencies between packages no longer block turbo. Only cycles in the task graph error, and `^build` with mutually dependent packages still errors — [blog 2.9](https://turborepo.dev/blog/2-9)

### Inferences
- Applying this to the template: the API moves to `apps/api`, keeping its own `package.json` with `"type": "module"`, its tsconfig and its Vitest config. A new frontend goes in `apps/web`. Packages such as a shared API contract (OpenAPI types or Zod schemas) belong in `packages/*`. A **JIT** package consumed by the NestJS API would require `nest build`/tsc to transpile a dependency in `node_modules`, which in practice does not happen, because Node ESM does not run `.ts` from dependencies without a loader. So a package shared between Nest and the frontend should probably be **Compiled** (`tsc` → `dist`, `exports` with `types` and `default`), which fits the template's ESM + NodeNext.
- The template does not use `paths`; confirm this in `tsconfig`. If it does, subpath imports are the direction the guide recommends.
- Drizzle tasks (`db:generate`, `db:migrate`) depend on database state or produce committed files. Declare them `cache: false`, or keep them outside turbo.

### Gaps
- The TS page has no official ESM-specific guidance (dual packages, `"type": "module"` in internal packages).

---

## 3. Environment variables (strict mode, env/globalEnv/passThroughEnv, .env, framework inference)

### Takeaway
**Strict mode has been the default since 2.0.** Tasks only see variables listed in `env`/`globalEnv` (which enter the hash) or in `passThroughEnv`/`globalPassThroughEnv` (available at runtime, outside the hash). Turbo **does not load `.env` files**: the app loads them, and the files must be declared in `inputs` to affect the hash. Framework inference adds `NEXT_PUBLIC_*`, `VITE_*` and similar automatically.

### Cited Findings
- Strict mode (default) means tasks see only the listed vars. Loose mode (`--env-mode=loose`) passes everything, which helps during migration but risks wrong cache hits. Caveat: strict mode "does not guarantee failure", because an app that tolerates a missing var can produce an unintended cache hit. CI vendor variables are also filtered unless listed — [Using environment variables](https://turborepo.dev/docs/crafting-your-repository/using-environment-variables)
- `globalEnv` affects every task's hash and `env` affects one task's. Both accept `*` wildcards and `!` negation. `passThroughEnv`/`globalPassThroughEnv` expose a var without hashing it, so use them "only when changes should not affect outputs" — [Using environment variables](https://turborepo.dev/docs/crafting-your-repository/using-environment-variables); [configuration reference](https://turborepo.dev/docs/reference/configuration)
- Framework inference applies per package: Next.js `NEXT_PUBLIC_*`, Vite `VITE_*`, Astro/SvelteKit `PUBLIC_*`, Expo `EXPO_PUBLIC_*`, plus CRA, Gatsby, Nuxt, Remix, SolidStart, Redwood and Sanity. Turn it off with `--framework-inference=false` or exclude with `"env": ["!NEXT_PUBLIC_*"]`. NestJS is not in the list — [Using environment variables](https://turborepo.dev/docs/crafting-your-repository/using-environment-variables)
- `.env`: "Turborepo does not load `.env` files into task runtime." Add them to `inputs` (`["$TURBO_DEFAULT$", ".env*"]`) or `globalDependencies`. Put `.env` files in each app rather than at the root; a root `.env` is acceptable only during migration. A `.env` file can supply vars that are not in `env`, so keep CI and production vars in `env` — [Using environment variables](https://turborepo.dev/docs/crafting-your-repository/using-environment-variables)
- A variable set inline during a task (`export X=1 && ...`) is invisible to the hash. Debug with `--summarize`. `eslint-config-turbo` flags vars used in code but missing from turbo.json — [Using environment variables](https://turborepo.dev/docs/crafting-your-repository/using-environment-variables)
- The official NestJS example uses `"globalDependencies": ["**/.env.*local"]` — [examples/with-nestjs/turbo.json](https://github.com/vercel/turborepo/tree/main/examples/with-nestjs)

### Inferences
- **Specific risk for this template:** the `int`/`e2e` tests use Testcontainers, which depends on `DOCKER_HOST`, `TESTCONTAINERS_*` and possibly `XDG_RUNTIME_DIR`/socket variables. In strict mode these vars **are filtered out** unless they are listed. They should go in `passThroughEnv` (runtime only, outside the hash) on the `test:int`/`test:e2e` tasks, or those tasks should get `cache: false`. Otherwise tests may fail to find Docker under turbo, especially with rootless Docker or Docker Desktop on WSL. This is an inference from the documented strict-mode behavior; I found no issue reporting it specifically.
- App vars (`DATABASE_URL`, JWT secrets and so on) that only matter at runtime, not at build time, do not need to be in the build task's `env`. They do need to reach `dev`/`start`/`test` through `passThroughEnv` or `env`.
- The API's `.env.example`/`.env` should live in `apps/api/`, in line with the per-app guidance.
- `eslint-config-turbo` requires ESLint, and the template uses oxlint, so this check would be lost (see section 6).

### Gaps
- I did not confirm whether `passThroughEnv` accepts wildcards. The reference only says that `env` does.

---

## 4. Docker: `turbo prune --docker`

### Takeaway
`turbo prune <app> --docker` produces `out/json/` (only the `package.json` files), `out/full/` (the pruned source plus root `package.json`/`turbo.json`) and a pruned lockfile, which lets a multi-stage Dockerfile cache the install layer. npm lockfile (`package-lock.json`) pruning is supported by the code (there is a `npm.rs` parser). The official example uses Yarn and Next.js; there is no official Dockerfile for NestJS or npm.

### Cited Findings
- The problem it solves: the shared lockfile changes when any app installs something, which would force the API to rebuild. `turbo prune api --docker` generates `out/json/`, `out/full/` and `out/package-lock.json`. Copy `json/` first, install, then copy `full/` — [Docker guide](https://turborepo.dev/docs/guides/tools/docker)
- The official example (`examples/with-docker`, Next.js standalone, Yarn) has four stages: `base` (Node Alpine + `libc6-compat`); `prepare` (downloads a pinned `turbo` binary from GitHub Releases, `TURBO_VERSION` default `2.11.5`, **verifies SHA256**, runs `turbo prune web --docker`); `builder` (installs from `out/json`, copies `out/full`, `turbo build`, optional `TURBO_TEAM`/`TURBO_TOKEN` as build args); and `runner` (non-root user). Build from the root with `docker build -f apps/web/Dockerfile .`. "Standalone binary archives start at turbo 2.11.5"; before that, install turbo through the package manager — [Docker guide](https://turborepo.dev/docs/guides/tools/docker); [examples/with-docker](https://github.com/vercel/turborepo/tree/main/examples/with-docker)
- Caveats: a `.dockerignore` excluding `node_modules` is needed, and remote cache tokens passed as build args **can persist in image history** — [Docker guide](https://turborepo.dev/docs/guides/tools/docker)
- `turbo prune` flags: `--docker`, `--out-dir` (default `./out`), `--use-gitignore` (default true), `--production` (removes workspace packages that appear only in devDependencies; added in 2.11 as "production pruning"). It follows **package** dependencies, not task dependencies. `globalDependencies` files (root tsconfig, `.env`) are **not copied** unless `futureFlags.pruneIncludesGlobalFiles` is set. It "is not a deployment tool" (unlike `pnpm deploy`, it does not produce a standalone `node_modules`) — [prune reference](https://turborepo.dev/docs/reference/prune); [blog index](https://turborepo.dev/blog)
- npm support: the `crates/turborepo-lockfiles/src` directory contains `npm.rs` alongside `pnpm`, `yarn1`, `berry` and `bun`, and the Docker guide shows `out/package-lock.json` — [turborepo-lockfiles source](https://github.com/vercel/turborepo/tree/main/crates/turborepo-lockfiles/src); [Docker guide](https://turborepo.dev/docs/guides/tools/docker). The prune reference page itself names only pnpm and Bun — [prune reference](https://turborepo.dev/docs/reference/prune)
- Prune bugs reported in 2025-2026, all closed: pnpm lockfile regression in 2.9.17+ (#13082, 2026-06); Bun hoisting under `--docker` (#15079, 2026-11); Yarn Berry `patch:` (#15147, 2026-11); "Local package peer dependencies cause install errors after prune" (#10985, 2025-10). None of the ones found concern npm — [GitHub issues search](https://github.com/vercel/turborepo/issues?q=prune)
- Deprecation: `turbo prune --scope` is replaced by a positional argument (`turbo prune api`) — [blog 2.9](https://turborepo.dev/blog/2-9)

### Inferences
- The template's current Dockerfile (`npm ci`, `nest build`, prod-deps stage) maps to: `prepare` (`turbo prune api --docker`), `builder` (`COPY out/json` + `out/package-lock.json`, `npm ci`, `COPY out/full`, `npx turbo build --filter=api`), and `prod-deps` (`npm ci --omit=dev` on the pruned lockfile, or `turbo prune api --docker --production`). The Drizzle migrations folder and the `migrate.cli.js` entrypoint stay inside `apps/api`.
- With workspaces, npm hoists `node_modules` to the root, so the runner stage must copy `/app/node_modules` **and** `/app/apps/api/dist` (plus `apps/api/node_modules`, if it exists) and set `WORKDIR` accordingly. This differs from the current Dockerfile.
- Because the TS guide says no root tsconfig is needed, the `globalDependencies`-not-copied caveat should not hurt, provided the shared tsconfig lives in a `packages/typescript-config` package.

### Gaps
- I did not find an official end-to-end Dockerfile with npm + `turbo prune` for a Node/Nest backend. The npm support conclusion comes from source code, not from an explicit statement in the docs.

---

## 5. CI: GitHub Actions, `--affected`, cache, Remote Cache, licensing and telemetry

### Takeaway
The official GitHub Actions guide installs dependencies and runs `turbo run build test`, with Remote Cache through OIDC (`vercel/setup-turborepo-remote-cache-action`) or `TURBO_TOKEN`/`TURBO_TEAM`. `--affected` detects GitHub Actions automatically (`GITHUB_BASE_REF`/`GITHUB_EVENT_PATH`) and needs history (`fetch-depth: 0` + `filter: blob:none`). The Vercel Remote Cache is **free on all plans**. Self-hosting is possible through the open Remote Cache API. turbo is **MIT**, with anonymous telemetry that can be disabled.

### Cited Findings
- The guide has a `ci.yml` for each package manager (npm included): `ubuntu-latest`, timeout 15 min, push to main plus PRs, checkout `fetch-depth: 2`, setup-node, install, build/test. Remote Cache options: **OIDC (recommended)** with `vercel/setup-turborepo-remote-cache-action` (needs `id-token: write`; sets `TURBO_TOKEN`/`TURBO_TEAM`), or a PAT in secrets. The `actions/cache` alternative caching `.turbo` (key `${{ runner.os }}-turbo-${{ github.sha }}`) is shown as an "older approach", pinned to turbo 1.2.5 in that section, which may be outdated. The page does not mention `--affected` — [GitHub Actions guide](https://turborepo.dev/docs/guides/ci-vendors/github-actions)
- `--affected` on GitHub Actions: for PRs it compares the base with the head. On push it uses `GITHUB_EVENT_PATH`; on a force push or a branch with no new commits it uses the parent of the branch's first commit. If the clone is too shallow, **every package counts as changed**, so it "falls back to running all tasks". Recommended: `actions/checkout` with `fetch-depth: 0` + `filter: blob:none`. `turbo query affected` compares against the merge-base with the default branch — [Constructing CI](https://turborepo.dev/docs/crafting-your-repository/constructing-ci). Note the conflict: the GH Actions guide uses `fetch-depth: 2` — [GitHub Actions guide](https://turborepo.dev/docs/guides/ci-vendors/github-actions)
- Official recommendation: rely on cache first (`turbo run lint check-types test` across the whole repo is fine because unchanged packages hit cache). Use `--affected` in large repos, **without Remote Cache**, or to cut down on downloads. Use `turbo query affected` to skip whole steps (install, containers) — [Constructing CI](https://turborepo.dev/docs/crafting-your-repository/constructing-ci)
- 2.10 (2026-06-24): `--affected` and `--filter` became composable. 2.9: `turbo query` is stable; `turbo query affected` replaces `turbo-ignore` (deprecated) — [blog index](https://turborepo.dev/blog); [blog 2.9](https://turborepo.dev/blog/2-9)
- The `affectedUsingTaskInputs` future flag makes `--affected` task-level, based on `inputs`, instead of package-level. It had bugs in 2026: #14359 (`turbo ls --affected` returned nothing) and #13636 (`--filter` not applied to the graph), both closed — [configuration reference](https://turborepo.dev/docs/reference/configuration); [issue #14359](https://github.com/vercel/turborepo/issues/14359); [issue #13636](https://github.com/vercel/turborepo/issues/13636)
- Remote Cache: Vercel Remote Cache is "free to use on all plans", even for projects not hosted on Vercel. Set it up with `turbo login` + `turbo link` (`--sso-team` for SSO). Self-hosting: any server that implements the Remote Cache API (OpenAPI spec, `v8` endpoints compatible with every version), using `turbo login --manual`. Community implementations: `ducktors/turborepo-remote-cache`, `AdiRishi/turborepo-remote-cache`, `brunojppb/turbo-cache-server`, `Tapico/tapico-turborepo-remote-cache`. Artifact signing: `remoteCache.signature: true` + `TURBO_REMOTE_CACHE_SIGNATURE_KEY` (HMAC-SHA256; artifacts that fail verification are treated as misses). The reference calls it "an integrity check, not a security feature". Logs are stored as artifacts, so do not print secrets — [Remote Caching](https://turborepo.dev/docs/core-concepts/remote-caching); [configuration reference](https://turborepo.dev/docs/reference/configuration)
- Cache flag deprecations in 2.9: `--no-cache` becomes `--cache=local:r,remote:r`; `--remote-only` becomes `--cache=remote:rw`; `--remote-cache-read-only` becomes `--cache=local:rw,remote:r`; `--parallel` becomes `persistent`/`with`; the daemon was removed — [blog 2.9](https://turborepo.dev/blog/2-9)
- License: the vercel/turborepo repo is **MIT** (GitHub API, 2026-12-05; about 31.4k stars; last push 2026-12-05) — [vercel/turborepo](https://github.com/vercel/turborepo)
- Telemetry: anonymous (command, version, CPU/OS, CI or not, workspace count). It does not collect task or package names, env vars or paths. Opt out with `turbo telemetry disable`, `TURBO_TELEMETRY_DISABLED=1` or `DO_NOT_TRACK=1`, and inspect with `TURBO_TELEMETRY_DEBUG=1`. The page does not say explicitly that it is on by default, but it implies so — [Telemetry](https://turborepo.dev/docs/telemetry)

### Inferences
- The template's "docs-only path filter + single required 'CI passed' check" model fits with `--affected`. The job always runs, so the required check is always reported, and turbo skips unaffected packages. The docs-only filter can stay at the workflow level or be replaced with `turbo query affected` to skip install and Docker steps.
- Without Remote Cache (to avoid tying a public template to a Vercel account), `--affected` + `fetch-depth: 0` is the official path that needs no token. Remote Cache can stay as an optional, opt-in step. A template created via "Use this template" does not inherit secrets or variables, so the CI must work without `TURBO_TOKEN`; turbo only falls back to the local cache when the token is missing.
- The `int`/`e2e` tests (Testcontainers) are not hermetic with respect to the external environment (the Postgres image). Caching their result by turbo hash is acceptable if the image is pinned. Otherwise consider `cache: false` on those tasks.

### Gaps
- I did not extract the full npm YAML from the GH Actions guide; the fetch tool truncated it. I found no official numbers comparing `actions/cache` with Remote Cache.

---

## 6. Official guides: Vitest, linting (oxlint/Prettier), NestJS, frontend examples

### Takeaway
For Vitest, Turborepo recommends **per-package test tasks** (cacheable). Vitest Projects at the root lose turbo's cache, and the hybrid is projects locally, turbo in CI. For oxlint/oxfmt it recommends **root tasks** (`//#lint`), except for type-aware linting. There is an official `with-nestjs` example (Nest 12 + Next 16, pnpm), but it is **community-maintained** (`maintainedByCoreTeam: false`), uses CommonJS + SWC + Jest, and so does not match the template's stack (ESM + Vitest + npm).

### Cited Findings
- Vitest has two options: (1) a `test` script per package, cached and parallelized by turbo, with merged coverage done by hand; (2) Vitest Projects at the root (`//#test`), where "you can't rely on Turborepo's caching" and "any change in any package will result in a cache miss". The hybrid uses projects locally and `turbo run test` in CI, with a shared `@repo/vitest-config` package (`"test": { "dependsOn": ["^test", "@repo/vitest-config#build"] }`). Watch mode goes in a separate task, `test:watch` with `cache:false` + `persistent:true`. Merged coverage uses the `blob` reporter, `outputs: ["coverage/blob/**"]` and `vitest --merge-reports` — [Vitest guide](https://turborepo.dev/docs/guides/tools/vitest)
- Oxc guide: "we recommend using Root Tasks rather than creating separate scripts in each of your packages" (`"//#lint": {}`, `"//#lint:fix": {"cache": false}`, `"//#format"`, `"//#quality": {"dependsOn": ["//#lint","//#format"]}`). Cost: "cache misses for all tasks when you upgrade versions or change configuration". With **type-aware** linting, use per-package tasks with `dependsOn: ["^build"]`, or `turbo run build --filter=./packages/* && turbo run lint` — [Oxc guide](https://turborepo.dev/docs/guides/tools/oxc)
- Other lint guides: ESLint, `eslint-config-turbo`, `eslint-plugin-turbo`, Biome, Oxc. 2.7 added a "Biome rule" — [llms.txt](https://turborepo.dev/llms.txt); [blog index](https://turborepo.dev/blog)
- `examples/with-nestjs` (updated 2026-11-19, PR #15085): pnpm 12.21.0, `turbo 2.11.13`, `engines.node >=26.13.1`. Apps: `api` (Nest 12.5.1, **build with `swc src -d dist`**, dev with `concurrently swc --watch + node --watch`, Jest 30, `check-types: tsc --noEmit -p tsconfig.build.json`, **no `"type": "module"`**, TypeScript 7.0.2) and `web` (Next 16.4.6, React 19.3, `type: module`). Packages: `@repo/api` (shared between api and web), `eslint-config`, `jest-config`, `typescript-config`, `ui`. `turbo.json`: `build` with `^build` and outputs `[".next/**","!.next/cache/**","!.next/dev/**","dist/**"]`; `check-types`, `dev`, `test` and `test:e2e` all with `dependsOn: ["^build"]`; `dev` with `cache:false, persistent:true`. `meta.json`: `"maintainedByCoreTeam": false` — [examples/with-nestjs](https://github.com/vercel/turborepo/tree/main/examples/with-nestjs)
- Reported problems with the NestJS example: #13049 (2026-06, `pnpm dev` failing on a `strictNullChecks` conflict, TS2564) and #11366 (2026-01, outdated `@nestjs/cli` causing DEP0190). #15114/#15115 (2026-11, "Web-only save stops the NestJS API in turbo watch TUI on Windows"). All closed — [GitHub issues](https://github.com/vercel/turborepo/issues?q=nestjs)
- Frontend examples in `examples/`: `with-nextjs`, `with-vite`, `with-vite-react`, `with-vitest`, `with-docker`, `with-npm`, `with-typeorm`, `with-prisma`, `with-nextjs-elysia`, `with-vue-nuxt`, `with-svelte`, `with-angular`, `with-tailwind`, `with-changesets`, `with-otel`, `with-mcp-servers`, `with-microfrontends`, and others. There is **no** `with-drizzle` — [examples/](https://github.com/vercel/turborepo/tree/main/examples)

### Inferences
- The template already uses Vitest projects (`unit`/`int`/`e2e`) **inside one package**. After the migration that config stays inside `apps/api`, and the per-package model applies naturally: `test`, `test:int` and `test:e2e` as turbo tasks of the `api` package. The "loses cache" caveat only applies to projects that span multiple packages at the root.
- The template uses `oxlint --type-aware`, so the Oxc guide points toward per-package lint, or root lint after building compiled packages. `tsc --noEmit` becomes per-package `check-types`. Prettier can be a root task (`//#format`). dependency-cruiser (`depcruise src test`) stays a per-package task in `apps/api`. `turbo boundaries` (section 7) only covers package-level boundaries and does not replace the template's intra-module rules.
- The `with-nestjs` example is a starting point for layout, not for the stack (CJS/SWC/Jest/pnpm against ESM/tsc via nest build/Vitest/npm). Diverging from it is expected, and the core team does not maintain it.

### Gaps
- No official example combines Nest + ESM + Vitest + Drizzle, so the migration will be custom work.

---

## 7. AI agents, releases and roadmap, maintenance (2025-2026)

### Takeaway
Turborepo is actively maintained (MIT, a stable release roughly every 3 months, canaries almost daily), with 3.0 being prepared through future flags since 2.9 (no date). For agents it offers `llms.txt`, Markdown docs (`.md` or `Accept: text/markdown`), an official **Agent Skill** (`npx skills add vercel/turborepo`), a managed block in `AGENTS.md` (`"agentGuidance": true`), `turbo docs "<query>"`, task `description` fields, and a cache shared across git worktrees. `turbo boundaries` and `turbo watch` exist; boundaries is still **experimental**.

### Cited Findings
- Agent resources: `/llms.txt`, `/sitemap.md`, `/agents.md` ("agent-facing discovery, including API and MCP surfaces"). Markdown docs via `curl -H "Accept: text/markdown"` or a `.md` suffix. Versioned docs on subdomains (e.g. `v2-7-6.turborepo.dev`). Skill: `npx skills add vercel/turborepo`. `"agentGuidance": true` in root `turbo.json` makes turbo maintain a marked block in the root `AGENTS.md` pointing to the docs **bundled with the installed turbo package** (offline, version-matched), while preserving the rest of the file; the docs recommend committing that block. `turbo docs "package configurations"`. `description` on tasks. "Turborepo automatically shares the local cache across worktrees" (parallel agents) — [AI guide](https://turborepo.dev/docs/guides/ai); [configuration reference](https://turborepo.dev/docs/reference/configuration)
- The `turborepo@add` skill came in 2.11.12. There is also an `examples/with-mcp-servers` example. I found no official Turborepo MCP server beyond the mention in `/agents.md` — [releases](https://github.com/vercel/turborepo/releases); [examples/](https://github.com/vercel/turborepo/tree/main/examples)
- Release timeline (stable `.0` versions, GitHub API): 2.0 2024-06-04 · 2.1 2024-08-27 · 2.2 2024-10-18 · 2.3 2024-11-14 · 2.4 2025-01-31 · 2.5 2025-04-03 · 2.6 2025-10-31 · 2.7 2025-12-19 · 2.8 2026-01-28 · 2.9 2026-03-30 · 2.10 2026-06-24 · 2.11 2026-09-18 — [releases](https://github.com/vercel/turborepo/releases)
- Highlights: 2.4 experimental Boundaries + experimental Watch Mode caching; 2.5 sidecar tasks (`with`), `turbo.jsonc`, `$TURBO_ROOT$`, Bun pruning; 2.6 microfrontends, Bun stable; 2.7 Devtools, composable configuration, Biome rule; 2.8 git worktrees, Agent Skill, AI docs, `turbo docs`, task descriptions; 2.9 "up to 96% faster" time-to-first-task, `turbo query` stable, cycles tolerated, deprecations ahead of 3.0; 2.10 graceful shutdown, deferred input hashing, composable `--affected`/`--filter`, local cache eviction; 2.11 native support for Rust, Python and Go, more package managers, production pruning — [blog index](https://turborepo.dev/blog); [blog 2.9](https://turborepo.dev/blog/2-9)
- 2.11.12+ (Nov 2026): experimental `turbo trace` (selects tests for Jest/Vitest/node test/Go/Rust; `turbo trace why`), `turbo setup` for tool management, pnpm v13 lockfile support — [releases](https://github.com/vercel/turborepo/releases)
- 3.0: no date. The goal is that moving from 2.9+ to 3.0 is "only a PR that removes the flags and bumps the version". The 2.9 post says the issue backlog dropped 70% after 2.8 (141 issues closed) and names Anthony Shew and Tom Knickman as the core team — [blog 2.9](https://turborepo.dev/blog/2-9)
- `turbo boundaries` ("This feature is experimental") checks imports of files outside the package and imports of packages not declared in `package.json`, with `tags` in the package's turbo.json and allow/deny rules for `dependencies`/`dependents`, including transitive ones. The boundaries page shows the rules under `boundaries.tags`, while the configuration reference shows them directly under `boundaries.<tag>`. The two pages are inconsistent, so check the schema — [boundaries reference](https://turborepo.dev/docs/reference/boundaries); [configuration reference](https://turborepo.dev/docs/reference/configuration)
- `turbo watch`: persistent tasks with `interruptible: true` get restarted. The `watchUsingTaskInputs` future flag exists. Bugs in 2026: #12433 (hang with mixed persistent/interruptible tasks), #14842 (does not build a package added while running), #15114 (Nest API stopped on Windows). Older: #9531 (2024, watch did not work in a single-package repo) — [configuration reference](https://turborepo.dev/docs/reference/configuration); [GitHub issues](https://github.com/vercel/turborepo/issues?q=watch)

### Inferences
- The repo already has `AGENTS.md`/`CLAUDE.md` with its own rules. `agentGuidance: true` would add a managed block to that file, which is compatible ("preserves other project instructions") but needs a decision (it changes AGENTS.md). The Turborepo skill could live alongside the Nest skills in `.claude/skills`.
- To orchestrate `dev` for API + web, `turbo dev` with `persistent` (and `with` if the web dev needs the API running) is the official path. `nest start --watch` stays the API's `dev` script; no `turbo watch` is needed.

### Gaps
- I did not read `/agents.md`, so whether an official Turborepo MCP server exists is unconfirmed.

---

## 8. Pitfalls and limitations relevant to this stack

### Takeaway
The main risks for this template are: strict env mode filtering Testcontainers/Docker vars; JIT packages being unusable from Nest ESM without a build; the absence of an official npm/Nest Dockerfile (prune with npm is supported but has less coverage); conflicting docs (`fetch-depth`, `check-types`, boundaries schema); and the NestJS example being community-maintained and on a different stack.

### Cited Findings
- Strict mode filters undeclared vars, including CI vendor vars — [Using environment variables](https://turborepo.dev/docs/crafting-your-repository/using-environment-variables)
- JIT packages require the consumer to transpile TS and cannot be cached — [Internal Packages](https://turborepo.dev/docs/core-concepts/internal-packages)
- Prune does not copy `globalDependencies` without a future flag and does not follow task dependencies — [prune reference](https://turborepo.dev/docs/reference/prune)
- `tsserver` uses a single TS version for the whole workspace — [TypeScript guide](https://turborepo.dev/docs/guides/tools/typescript)
- Root tasks (lint/format) lose cache for everything when the tool version or config changes — [Oxc guide](https://turborepo.dev/docs/guides/tools/oxc)
- A shallow clone makes `--affected` run everything — [Constructing CI](https://turborepo.dev/docs/crafting-your-repository/constructing-ci)
- `SIGINT` was not forwarded properly with `script-shell=sh` (#12652, 2026-04, closed). Docker compose containers did not stop on Ctrl+C under turbo (#10020, 2025-02, closed). False "No locally installed turbo" warning in nested npm workspaces (#15029, 2026-11, closed) — [GitHub issues](https://github.com/vercel/turborepo/issues)
- `--parallel` and the daemon are deprecated, and `--no-cache` is replaced by `--cache=` — [blog 2.9](https://turborepo.dev/blog/2-9)

### Inferences
- Main costs of the migration: moving `src/`, `test/`, `drizzle/`, `docs`-referenced paths, the Dockerfile, the CI workflow, dependabot (`directory: /` still works with npm workspaces because the lockfile is at the root), `.claude/skills` and `AGENTS.md` (commands change to `turbo run ...` or `npm run -w apps/api ...`), plus the template's docs (`docs/reference/arquitetura.md`, the how-tos). The scripts in the root `package.json` turn into turbo delegators.
- Template downstream projects ("Use this template") would get the monorepo from scratch. There is no impact on existing projects, which do not receive updates.

### Gaps
- I found no issues specific to npm workspaces + `turbo prune` in 2025-2026 (search: "prune npm package-lock"). That suggests stability or low usage, but does not prove either.
