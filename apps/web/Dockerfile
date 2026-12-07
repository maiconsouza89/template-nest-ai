# Production image. Build from the repository root:
# `docker build -f apps/web/Dockerfile -t template-nest-ai-web .`
# The exact version is what Dependabot bumps; keep its major equal to .nvmrc
# and the version equal to apps/api/Dockerfile.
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
RUN TURBO_TELEMETRY_DISABLED=1 turbo prune web --docker

# Builds the standalone server. The install layer is rebuilt only when a
# package.json or the lockfile changes. No `generate`: the types of the API
# are committed, and the API is not in the pruned context.
FROM base AS build
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=prune /app/out/json/ .
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm install --store-dir /var/cache/pnpm --frozen-lockfile
COPY --from=prune /app/out/full/ .
RUN pnpm --filter web run build

FROM node
# HOSTNAME so the server is reachable from outside the container. The rest of
# the environment, API_URL, comes from the platform.
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
# The standalone output has the server and only the dependencies it imports;
# the static files are copied beside it, where the server looks for them.
# Owned by the user of the app: the server writes its prerender cache in
# apps/web/.next.
COPY --from=build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /app/apps/web/public ./apps/web/public
# The only env files `next build` copies into the standalone output. The build
# context already leaves them out: a second barrier.
RUN rm -f apps/web/.env apps/web/.env.production
# The unprivileged user of the official image.
USER node
# The value of PORT.
EXPOSE 3000
# Exec form and no pnpm in between: node is the process that receives SIGTERM.
CMD ["node", "apps/web/server.js"]
