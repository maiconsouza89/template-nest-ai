# Benchmarks, adoption data and independent comparisons of JS/TS monorepo tooling (as of 2026-12-05)

Legend: **[VENDOR]** = published by the tool's maker or a competitor with a stake; **[INDEP]** = independent third party; **[PRIMARY-DATA]** = raw registry/API numbers pulled directly by this researcher on 2026-12-05. Data older than 2024 is flagged **[PRE-2024]**.

## 1. Published performance benchmarks: what they measure and whether they matter at small scale

### Takeaway
The only widely cited head-to-head benchmark (Nx's `vsavkin/large-monorepo`) is vendor-run, sized for a "medium-size enterprise" repo (5 Next.js apps, 25 libraries of 250 components), measures cached task-runner overhead, and its own authors say Turborepo's cache restore is "likely fast enough for many small and mid-size repos". Turborepo's own 2.9 numbers show that on a 6-package repo the absolute overhead saved is about half a second. I found no credible independent benchmark from 2024-2026. At 2-4 packages, orchestrator speed is not a meaningful selection criterion.

### Cited Findings
- **[VENDOR, Nx] `vsavkin/large-monorepo`**. Repo: 5 shared buildable packages with 250 components each, plus 5 Next.js apps built from 20 app-specific libraries of 250 components each. The README calls it a "medium-size enterprise repo" and claims "about 26k components" (inconsistent with 25 × 250 = 6,250; the README doesn't explain this). — [GitHub vsavkin/large-monorepo](https://github.com/vsavkin/large-monorepo)
- Results on the README (run Feb 12, 2025, M2 Max MacBook Pro, macOS 14): average Lage 1258.6, Turbo 1432.4, Nx 191.7 (the units aren't stated; the README reports "Nx is 7.47x faster than Turbo" and "6.57x faster than Lage"). Lerna isn't benchmarked. Distributed execution isn't benchmarked. — [GitHub vsavkin/large-monorepo](https://github.com/vsavkin/large-monorepo)
- Methodology caveats stated by the authors: the repo "doesn't use any incrementality". The speed is attributed to the Nx daemon, incremental data structures and Rust, which is the authors' explanation, not independently verified. Results are hardware-specific, and on Windows the gap would widen. The authors also concede that **Turbo's cache restoration "is likely fast enough for many small and mid-size repos"** and that Nx's advantage matters for large repos and distributed execution. — [GitHub vsavkin/large-monorepo](https://github.com/vsavkin/large-monorepo)
- Repo activity: 525 GitHub stars, last push 2025-02-12. The benchmark has not been refreshed for Turborepo 2.9's performance work (March 2026). — [PRIMARY-DATA] GitHub API `repos/vsavkin/large-monorepo`, queried 2026-12-05
- **[VENDOR, Vercel] Turborepo 2.9 (March 30, 2026)**: "Time to First Task" (from `turbo run` until the first script starts) compared with 2.8.0, on an Apple M4 Max with 36 GB RAM, macOS 15.7.1:
  - Vercel backend monorepo, 1,037 packages: 8.1s → 716ms (−91%).
  - Vercel frontend monorepo, 132 packages: 1.9s → 361ms (−81%).
  - **`create-turbo` starter, 6 packages: 676ms → 132ms (−80%), about 0.54s saved per invocation.**
  - Best case seen across open and closed source repos: −96%.
  - [Turborepo 2.9 blog](https://turborepo.dev/blog/2-9); companion engineering post: [Vercel: Making Turborepo 96% faster with agents, sandboxes and humans](https://vercel.com/blog/making-turborepo-ninety-six-percent-faster-with-agents-sandboxes-and-humans)
- The Vercel engineering post (per search snippet) reports task-graph computation "81-91% faster" and "11x faster" Time to First Task on a 1,000+ package repo. One Rust change (a faster hashing crate) gave about 6%. — [Vercel blog](https://vercel.com/blog/making-turborepo-ninety-six-percent-faster-with-agents-sandboxes-and-humans)
- Turborepo's Go → Rust port is documented in a series of Vercel posts (the completion post is undated in the search results). — [Vercel: Finishing Turborepo's migration from Go to Rust](https://vercel.com/blog/finishing-turborepos-migration-from-go-to-rust); [How Turborepo is porting from Go to Rust](https://vercel.com/blog/how-turborepo-is-porting-from-go-to-rust)
- **[User case study, Nx-favourable] Porsche Digital tech radar (July 2025)**: the Taycan team used Turborepo for about 6 months, then moved to Nx with Nx Cloud. Reported results:
  - Average CI build time: 12 min → 4.2 min (−65%).
  - Cache hit rate: about 40% → about 78%.
  - Local dev rebuild: 45s → 8s.
  - Flaky test reruns: manual → automatic via Nx Agents.
  - The gains come largely from Nx Cloud (remote cache + distributed agents), not raw scheduler speed. Repo size isn't stated. — [Porsche Digital Technology Radar: Nx](https://opensource.porsche.com/porschedigital-technology-radar/tools/nx/)
- "Independent" 2026 comparisons in search results (dev.to, tech-insider.org, pkgpulse, devtoollab, digitalapplied) give **contradictory** speed figures: one says Turborepo is 16% slower than Nx on single-machine CI, another says Turborepo is "3x faster than Nx". Several show content-farm markers, such as fabricated-looking version numbers ("Turbopack 1.0 with Rust 1.85", a post titled "in 2027", Nx 24.1.0 vs 22). **These are not reliable and shouldn't be cited as benchmarks.** — e.g. [dev.to "We ditched Nx 17 for Turborepo 2.0"](https://dev.to/johalputt/we-ditched-nx-170-for-turborepo-20-and-cut-monorepo-build-times-by-45-3-month-retrospective-2pkm), [tech-insider.org](https://tech-insider.org/turborepo-vs-nx-vs-lerna-2026/)

### Inferences
- What these benchmarks measure is orchestrator overhead plus cache-hit replay on large graphs. In a 2-4 package repo (Nest API + frontend + maybe a shared lib), task overhead is sub-second for either tool (Turborepo's own 6-package figure is 132ms). Wall-clock time will be dominated by `tsc`, Vitest, Docker builds and DB-backed integration/e2e tests, which no orchestrator speeds up except through cache hits.
- Caching (local or remote) matters more than the scheduler at small scale. Its value depends on how often CI re-runs unchanged packages. With 2-4 packages and a path-filtered GitHub Actions setup, the gain may be modest.
- The Porsche numbers show the CI wins come from remote cache and distributed execution (paid Nx Cloud features), not from the open-source runner.

### Gaps
- I found no credible, reproducible third-party benchmark (2024-2026) comparing Nx, Turborepo, moon and plain workspaces at small scale.
- I found no published benchmark for moon, Rush or Lage after 2024, apart from Lage's numbers in the Nx repo.
- I couldn't confirm the Go→Rust completion date from primary text.

## 2. Adoption: npm downloads, GitHub stars, State of JS

### Takeaway
By npm downloads, Turborepo overtook Nx during 2026 and now leads by about 3x weekly. However, turbo's curve shows an abrupt roughly 8x jump in 12 months that likely reflects CI, sandbox or agent installs more than new teams. In State of JS 2025 (survey Nov 2025, results Feb 2026), the top "monorepo tool" is plain pnpm workspaces (38%), then "None" (30%) and npm Workspaces (21%). Turborepo (16.8%) and Nx (16.4%) are tied. Moon (0.2%) and Rush (0.7%) are niche.

### Cited Findings
**npm downloads [PRIMARY-DATA], npm registry API, queried 2026-12-05**

Last week (2026-11-28 to 2026-12-04), via `https://api.npmjs.org/downloads/point/last-week/<pkg>`:

| Package | Downloads |
|---|---|
| `turbo` | 50,600,611 |
| `nx` | 15,986,403 |
| `lerna` | 2,034,239 |
| `@microsoft/rush` | 1,348,245 |
| `@moonrepo/cli` | 461,128 |
| `lage` | 26,656 |
| `pnpm` (CLI package only; most pnpm installs come via corepack or standalone) | 372,233,371 |

Monthly totals, via `https://api.npmjs.org/downloads/point/<start>:<end>/<pkg>`:

| Month | turbo | nx | lerna | @moonrepo/cli |
|---|---|---|---|---|
| Nov 2023 **[PRE-2024]** | 7.04M | 15.69M | 5.32M | 31K |
| Nov 2024 | 14.15M | 20.30M | 5.89M | 206K |
| May 2025 | 18.55M | 22.82M | 7.10M | 280K |
| Nov 2025 | 24.75M | 27.21M | 6.50M | 286K |
| May 2026 | 64.53M | 37.20M | 7.63M | 405K |
| Nov 2026 | 193.85M | 63.80M | 8.12M | 1.60M |

**GitHub stars [PRIMARY-DATA], GitHub API, queried 2026-12-05**

| Repo | Stars |
|---|---|
| lerna/lerna | 36,029 |
| vercel/turborepo | 31,428 |
| nrwl/nx | 29,511 |
| bazelbuild/bazel | 26,167 |
| microsoft/rushstack | 6,515 |
| moonrepo/moon | 4,218 |
| microsoft/lage | 818 |
| pnpm/pnpm | 37,221 |
| oven-sh/bun | 97,252 |

All of these repos were pushed to within the last 2 days.

**State of JS 2025 [INDEP survey]**
- The 2025 edition ran in November 2025 and was published in February 2026. The Monorepo Tools section was downgraded to a single usage question, with no satisfaction or retention data, to make room for a back-end section. — [InfoQ, Mar 2026](https://www.infoq.com/news/2026/03/state-of-js-survey-2025)
- Usage counts (n = 10,251), from [State of JS 2025: Other tools](https://2025.stateofjs.com/en-US/other-tools/). Percentages are calculated by this researcher.

| Tool | Respondents | Share |
|---|---|---|
| pnpm | 3,940 | 38.4% |
| None | 3,050 | 29.8% |
| npm Workspaces | 2,129 | 20.8% |
| Turborepo | 1,718 | 16.8% |
| Nx | 1,682 | 16.4% |
| Yarn Workspaces | 1,341 | 13.1% |
| `bun install` | 1,123 | 11.0% |
| Lerna | 794 | 7.7% |
| Yalc | 145 | 1.4% |
| Rush | 74 | 0.7% |
| Moon | 23 | 0.2% |
| Deno | 21 | 0.2% |

**State of JS 2024 [INDEP survey]**
- "Used at work" counts (n = 10,068), from [State of JS 2024: Monorepo tools](https://2024.stateofjs.com/en-US/libraries/monorepo_tools/). Percentages are calculated by this researcher.

| Tool | Respondents | Share |
|---|---|---|
| pnpm | 3,508 | 34.8% |
| None | 2,928 | 29.1% |
| npm Workspaces | 2,438 | 24.2% |
| Nx | 1,917 | 19.0% |
| Yarn Workspaces | 1,784 | 17.7% |
| Turborepo | 1,412 | 14.0% |
| Lerna | 1,230 | 12.2% |
| Yalc | 221 | 2.2% |
| Rush | 147 | 1.5% |

- Write-ins: Bun 42, Deno 16, Moon 16, Wireit 6.
- Overall monorepo-tool happiness: 3.3 / 4 (n = 10,227).
- Top freeform pain points (n = 854): configuration 137, excessive complexity 108, package management issues 107, dependencies 81, performance 54, breaking changes 53, docs 38, TypeScript support 33, caching 25. Performance ranks well below configuration and complexity.
- The 2024 page doesn't expose per-tool retention or satisfaction values in text form. — [State of JS 2024: Monorepo tools](https://2024.stateofjs.com/en-US/libraries/monorepo_tools/)

### Inferences
- Between the two State of JS editions, Turborepo rose (14.0% → 16.8%) while Nx (19.0% → 16.4%) and Lerna (12.2% → 7.7%) fell. They are now roughly tied among survey respondents. The wording differs slightly between years ("used at work" vs "regularly use"), so compare loosely.
- About two-thirds of respondents use either no monorepo tool or only package-manager workspaces (pnpm/npm/yarn/bun). Using no orchestrator is the mainstream choice, not a fringe one.
- turbo's jump from 24.7M (Nov 2025) to 193.8M (Nov 2026) monthly downloads, about 7.8x in a year, far outpaces the survey's modest share change. It most likely reflects automated installs (CI, ephemeral sandboxes, AI-agent scaffolds, `npx create-turbo`, transitive installs) rather than proportional team adoption. Downloads are a weak adoption proxy here.
- moon's November 2026 jump (405K → 1.6M monthly) is also notable, but its survey share is tiny (23 respondents).
- Lerna's large star count is historical. Its share is declining in the survey even as downloads stay flat at around 8M per month (legacy and transitive use).

### Gaps
- No per-tool satisfaction or retention data exists for 2025, because the section was reduced to a single question. The 2024 per-tool retention numbers aren't available in text form on the page.
- I didn't fetch npmtrends charts. All figures come directly from the registry API (same underlying data).
- I couldn't determine what share of turbo downloads is automated.

## 3. Notable public migrations between tools and stated reasons

### Takeaway
Well-documented, first-party migration write-ups from 2024-2026 are scarce. The best-sourced one is Porsche's Taycan team moving from Turborepo to Nx (July 2025), for code-level dependency graph, module boundaries, generators and Nx Cloud CI. Movement the other way (Nx to Turborepo) is described mainly by Vercel's docs and dev.to posts, which cite lock-in, Nx-specific executors and plugins, and a simpler mental model. Both vendors publish migration guides that frame the other tool negatively.

### Cited Findings
- **Porsche Digital (Turborepo → Nx), July 2025.** The team used Turborepo for about 6 months, then cited three limitations:
  - "Task graph intelligence": "Nx understands project dependencies at the code level, not just the package.json level."
  - Module boundary enforcement via `@nx/enforce-module-boundaries` and team tags.
  - Code generation via `nx generate`.
  - [Porsche Digital Technology Radar: Nx](https://opensource.porsche.com/porschedigital-technology-radar/tools/nx/)
- **[VENDOR, Vercel] Turborepo's "Migrating from Nx" guide**: Nx users "often cite removing Nx-specific code from their codebase as a key motivation". Migrating "will likely require deleting previous configuration… and replacing it with less configuration for Turborepo". — [Turborepo docs: Migrating from Nx](https://turborepo.dev/docs/guides/migrating-from-nx)
- **[VENDOR, Nx] Nx's "from Turborepo" guide** claims Nx is a superset of Turborepo that can do everything Turborepo does without extra configuration. It also says Nx infers build, dev, start and lint targets for Next.js and ESLint. Nx's comparison docs argue that without input scoping, Turborepo's cache is invalidated by any file change, including tests. — [Nx docs: from Turborepo](https://nx.dev/docs/kb/from-turborepo); [Nx: Turbo and Nx](https://nx.dev/guides/turbo-and-nx)
- dev.to posts reporting Nx → Turborepo moves for a "simpler mental model" and to avoid "custom executors" exist. Their numbers (for example "89% of engineers preferred", "45% faster builds") are unverifiable, and at least one post contains speculative predictions. Treat these as anecdote only. — [dev.to: Why I chose Turborepo over Nx](https://dev.to/saswatapal/why-i-chose-turborepo-over-nx-monorepo-performance-without-the-complexity-1afp); [dev.to: Hidden challenges of Nx to Turborepo migration](https://dev.to/harsimran_singh_8d533462f/beyond-the-docs-the-hidden-challenges-of-nx-to-turborepo-migration-36b0)
- Older, frequently cited case **[PRE-2024]**: Novu's "How we reduced our Node.js monorepo build time by 70%" (dev.to). It is listed in search results; I didn't re-verify its content. — [dev.to/novu](https://dev.to/novu/how-we-reduced-our-nodejs-monorepo-build-time-by-70-3oma)
- Mixmax's "Monorepos: why we made the switch" (December 18, 2024) appeared in search results; I didn't verify which tool it chose. — [Mixmax engineering](https://mixmax.com/engineering/monorepos-why-we-made-the-switch)

### Inferences
- The stated reasons for going to Nx (boundaries, generators, distributed CI) are large-team, many-package concerns. The stated reasons for leaving Nx (lock-in, plugin and executor layer, config surface) are concerns that apply at any size. That asymmetry favours the lighter option for a 2-4 package repo.
- This repo already enforces architecture rules in `npm run lint` (per AGENTS.md). Nx's module-boundary rule would partly duplicate existing tooling.

### Gaps
- I found no high-profile OSS project (2024-2026) with a primary-source write-up of dropping both orchestrators in favour of plain workspaces.
- Well-known moves such as Storybook to Nx are **[PRE-2024]** and weren't re-verified here.

## 4. Package managers for workspaces: benchmarks, recommendations, npm workspaces limitations

### Takeaway
pnpm's official benchmark (refreshed December 4, 2026) shows pnpm 12 installing about 5-10x faster than npm 12 in clean and cached scenarios. pnpm also offers catalogs, the `workspace:` protocol, isolated `node_modules` (no phantom deps) and build-script security, none of which npm offers. Turborepo docs support npm, pnpm, yarn, bun (and newer nub and aube) without recommending one. pnpm is also the most-used "monorepo tool" in State of JS 2024 and 2025.

### Cited Findings
- **[VENDOR, pnpm] pnpm.io/benchmarks**, data fetched December 4, 2026 from the pnpm/benchmarks repo.
  - Setup: npm 12.2.3 vs pnpm 11.29.0 vs pnpm 12.25.0, emulated 50ms / 200Mbps link, best of the last 3 runs. Yarn and Bun are **not** in the current table.
  - "alotta-files" fixture:

    | Scenario | npm | pnpm 11 | pnpm 12 | pnpm 12 + global store |
    |---|---|---|---|---|
    | Clean | 44.9s | 7.48s | 4.49s | — |
    | Lockfile only | 10.4s | 4.84s | 3.65s | — |
    | Cache + lockfile | 5.42s | 2.16s | 861ms | 215ms |
    | Everything warm | 757ms | 507ms | 17ms | — |
    | Update | 3.37s | 3.43s | 888ms | — |

  - "alotta-packages" fixture (about 1 GB, 14 toolchains):

    | Scenario | npm | pnpm 11 | pnpm 12 |
    |---|---|---|---|
    | Clean | 1m40s | 25.7s | 14.0s |
    | Cache + lockfile | 14.7s | 4.89s | 2.17s |
    | Everything warm | 1.62s | — | 20ms |

  - [pnpm benchmarks](https://pnpm.io/benchmarks)
- **[VENDOR, pnpm] Feature comparison (pnpm vs npm)**.
  - pnpm only: catalogs, content-addressable store, side-effects cache, config dependencies, hooks, build-script security, auto-install before script run, managing runtimes and its own version, JSR support, `licenses list`.
  - Both: workspaces, isolated and hoisted `node_modules` (isolated is pnpm's default, hoisted is npm's), patching, overrides, SBOM.
  - [pnpm feature comparison](https://pnpm.io/feature-comparison)
- **Catalogs** (pnpm): dependency version ranges defined once in `pnpm-workspace.yaml` and referenced as `catalog:` or `catalog:<name>`. On `pnpm publish` or `pack`, `catalog:` and `workspace:` are replaced with concrete ranges. Recent additions: `workspace:` ranges in catalogs (v12.2.0) and `file:`/`link:` entries (v12.6.0). — [pnpm docs: Catalogs](https://pnpm.io/catalogs)
- **[INDEP] Andrew Nesbitt, "Workspaces and monorepos in package managers" (January 18, 2026)**:
  - npm has no `workspace:` protocol, "making it easier to accidentally publish a package that references a local path". pnpm and Yarn (incl. Berry) support it.
  - npm and Yarn 1 hoist to the root `node_modules`, so a package can import undeclared deps that break when installed standalone (phantom deps). pnpm and Yarn PnP prevent this.
  - Workspaces handle linking, not build order. A TypeScript package must compile before dependents see its types, and task ordering and caching are what Turborepo and Nx add.
  - [nesbitt.io](https://nesbitt.io/2026/01/18/workspaces-and-monorepos-in-package-managers)
- **[VENDOR, Vercel] Turborepo docs** list pnpm, yarn, npm, bun, nub and aube as supported, with no stated preference.
  - pnpm uses `pnpm-workspace.yaml`. The others use the `workspaces` field in `package.json`.
  - A lockfile is "key to reproducible behavior"; without one, behaviour is unpredictable.
  - Nested globs like `apps/**` are unsupported.
  - Examples pin the package manager via `devEngines.packageManager`.
  - [Turborepo: Structuring a repository](https://turborepo.dev/docs/crafting-your-repository/structuring-a-repository)
- Phantom-dependency breakage on migrating npm → pnpm is a documented real-world experience. — [Mergify: npm to pnpm phantom dependencies](https://mergify.com/blog/npm-to-pnpm-phantom-dependencies/)
- **Remote cache cost**:
  - **[VENDOR, Vercel]** Vercel Remote Cache is free on all plans, subject to fair use (cited limits: 100GB/month uploads on Hobby, 1TB on Pro, 4TB on Enterprise). Self-hosting via the open API is supported (`--manual` login). Community servers include ducktors/turborepo-remote-cache and garden-snail (a NestJS server with S3 storage). — [Vercel changelog: free remote cache](https://vercel.com/changelog/free-vercel-remote-cache); [Vercel docs: Remote caching](https://vercel.com/docs/monorepos/remote-caching); [Turborepo docs: Remote caching](https://turborepo.dev/docs/core-concepts/remote-caching)
  - Vercel's Hobby tier is reportedly for non-commercial use, per a third-party write-up I didn't verify against Vercel's ToS. — [leanopstech](https://leanopstech.com/blog/turborepo-remote-cache-self-hosted/)
  - **[VENDOR, Nx]** Nx Cloud: Hobby is free with 50K monthly credits. Team is from $29/month. The CI plan (beta) is from $99/month (with a $0 base fee during the beta), billed at $0.00055 per credit, with 25 concurrent workers. Enterprise offers single-tenant or on-prem deployment. — [Nx pricing](https://nx.dev/pricing)

### Inferences
- For a Nest API + frontend repo, npm's hoisting lets the API accidentally import a frontend dependency, or vice versa, and still pass locally. pnpm's isolated layout surfaces that immediately, which is a real correctness win even at 2 packages.
- The template currently uses npm, so switching to pnpm is the larger change, not adding an orchestrator. Switching is likely to surface phantom deps on migration.
- At 2-4 packages, install-time gains (seconds) matter more in CI with Docker layer caching than orchestrator overhead (milliseconds).
- `pnpm -r --filter` / `pnpm --filter ...^` covers topological script running without an orchestrator, though without caching. This is a known pnpm feature, but I didn't re-verify it in this session.

### Gaps
- No current independent benchmark of `bun install` vs pnpm vs npm for workspaces. pnpm's page dropped Yarn and Bun from its table, and I didn't fetch Bun's own (vendor) numbers.
- Neither the Turborepo nor the Nx docs fetched here state a preferred package manager.
- I couldn't fetch the Nx docs page "nx-vs-turborepo" (HTTP 404 at two URLs), so the Nx-side feature table is from search snippets only.

## 5. Qualitative comparisons (2025-2026): complexity, lock-in, config surface, CI cost, learning curve

### Takeaway
Credible qualitative sources are thin and much of the 2026 comparison content is low-quality SEO material. The consistent signal across vendor docs, the Porsche radar and community posts:
- **Turborepo** is a thin task runner with a single `turbo.json`, no say over code boundaries, and a free remote cache.
- **Nx** adds code-level graph analysis, boundaries, generators and paid distributed CI, at the cost of more config surface and plugin coupling.
- **Plain pnpm workspaces** are the commonly recommended default for small repos.

### Cited Findings
- Survey pain points for monorepo tools are dominated by configuration (137) and excessive complexity (108), not performance (54). — [State of JS 2024: Monorepo tools](https://2024.stateofjs.com/en-US/libraries/monorepo_tools/)
- Turborepo intentionally doesn't decide which package may import which. Nx adds generators and enforced boundaries "when the estate gets large". Turborepo is described as fitting repos with fewer than 50 packages, and pnpm workspaces alone as the default for small repos. These are from secondary blogs of mixed quality and should be treated as opinion. — [dev.to: Monorepo in 2026: Turborepo vs Nx vs pnpm workspaces](https://dev.to/arenasbob2024cell/monorepo-in-2026-turborepo-vs-nx-vs-pnpm-workspaces-44l2); [dev.to: Turborepo vs Nx vs moon 2026](https://dev.to/royce_fabbd83cb268312e928/turborepo-vs-nx-vs-moon-monorepo-tools-2026-gc4); [digitalapplied decision matrix, June 16, 2026](https://www.digitalapplied.com/blog/monorepo-strategy-2026-turborepo-nx-decision-matrix)
- **[VENDOR, Vercel]** frames Nx's plugin and executor layer as lock-in; migrating away means deleting configuration. — [Turborepo: Migrating from Nx](https://turborepo.dev/docs/guides/migrating-from-nx)
- **[VENDOR, Nx]** frames Nx as a superset with inferred targets ("Project Crystal"-style inference for Next.js and ESLint). — [Nx: from Turborepo](https://nx.dev/docs/kb/from-turborepo)
- **AI-agent tooling (vendor)**: Turborepo 2.9 promotes `turbo query` to stable and exposes `turbo query --schema` (GraphQL) "so coding agents can write queries about your repo". It also ships "Turborepo Agent Skills" (`skills add vercel/turborepo`). — [Turborepo 2.9 blog](https://turborepo.dev/blog/2-9)
- **Secondary tools (short)**:
  - moon: 4.2K stars, 461K weekly downloads, 0.2% State of JS 2025 usage. — [PRIMARY-DATA] GitHub/npm APIs 2026-12-05; [State of JS 2025](https://2025.stateofjs.com/en-US/other-tools/)
  - Rush: 6.5K stars (rushstack), 1.35M weekly downloads, 0.7% usage. — same sources
  - Lage (Microsoft): 818 stars, 27K weekly downloads. It appears only as a baseline in Nx's benchmark. — [PRIMARY-DATA]; [vsavkin/large-monorepo](https://github.com/vsavkin/large-monorepo)
  - Bazel: 26K stars, rarely chosen for JS-only repos. Not in State of JS options.

### Inferences
- For 1-3 developers plus AI agents, config surface is a direct cost. Every `turbo.json` pipeline or Nx `project.json`/plugin is something agents must read and keep consistent.
  - Plain pnpm workspaces add one YAML file plus `--filter` scripts.
  - Turborepo adds one `turbo.json` plus a devDependency.
  - Nx adds `nx.json`, plugins, a daemon, and usually Nx Cloud prompts.
- Remote cache cost is $0 for Turborepo (self-hosted or Vercel fair use) and $0 on Nx Cloud Hobby (50K credits). At this scale neither is a cost driver. The question is vendor account coupling, not money.
- A low-regret path suggested by the data: pnpm workspaces now, and add Turborepo later (one file, easy to remove) if CI caching becomes worthwhile. Nx is justified mainly if module boundaries or generators are wanted beyond what the repo's existing arch lint provides.

### Gaps
- I found no credible independent engineering-blog comparison (for example from a well-known company blog) in 2025-2026 that quantifies learning curve or CI cost at small scale. Most 2026 "comparison" posts are SEO or AI-generated and contradictory.
- I didn't verify moon, Rush or Bazel docs directly. Their characterisation here rests only on adoption numbers.
