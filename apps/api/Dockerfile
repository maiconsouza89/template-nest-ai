# Production image. Build from the repository root:
# `docker build -f apps/api/Dockerfile -t template-nest-ai .`
# The exact version is what Dependabot bumps; keep its major equal to .nvmrc.
FROM node:26.14.0-slim AS node

# pnpm at the version of devEngines.packageManager in the root package.json. Only the
# stages that install or build have it.
FROM node AS base
WORKDIR /app
RUN --mount=type=bind,source=package.json,target=/tmp/package.json \
    npm install --global "pnpm@$(node -p "require('/tmp/package.json').devEngines.packageManager.version")"

# The part of the monorepo the app needs: out/json has the package.json files
# and the pruned lockfile, out/full has the sources. turbo is installed at the
# version of devDependencies in the root package.json, the one the lockfile
# has, and before the sources are copied: a change in the code does not
# download it again.
FROM base AS prune
RUN --mount=type=bind,source=package.json,target=/tmp/package.json \
    npm install --global "turbo@$(node -p "require('/tmp/package.json').devDependencies.turbo")"
COPY . .
RUN TURBO_TELEMETRY_DISABLED=1 turbo prune api --docker

# Compiles to dist/ with the devDependencies (Nest CLI, TypeScript). The
# install layer is rebuilt only when a package.json or the lockfile changes.
FROM base AS build
COPY --from=prune /app/out/json/ .
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm install --store-dir /var/cache/pnpm --frozen-lockfile
COPY --from=prune /app/out/full/ .
RUN pnpm --filter api run build
# Only what the app imports at run time, copied out of the monorepo. Optional
# packages stay: that is how a native dependency ships the binary of each
# platform.
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm deploy --store-dir /var/cache/pnpm --filter api --prod /prod/api

FROM node
# Read by the app and by its packages (JSON logs, OpenAPI off, in-memory auth
# stores refused). The rest of the environment comes from the platform.
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /prod/api/node_modules ./node_modules
COPY --from=build /app/apps/api/dist ./dist
# package.json marks the code as ESM; drizzle/ is what the release step
# `node dist/database/migrate.cli.js` applies.
COPY apps/api/package.json ./
COPY apps/api/drizzle ./drizzle
# The unprivileged user of the official image.
USER node
# The default of PORT.
EXPOSE 3000
# Exec form and no pnpm in between: node is the process that receives SIGTERM.
CMD ["node", "dist/main.js"]
