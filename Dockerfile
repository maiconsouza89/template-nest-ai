# Production image. Build: `docker build -t template-nest-ai .`
# The exact version is what Dependabot bumps; keep its major equal to .nvmrc.
FROM node:26.14.0-slim AS node

# pnpm at the version of devEngines.packageManager in package.json. Only the
# stages that install or build have it.
FROM node AS base
WORKDIR /app
RUN --mount=type=bind,source=package.json,target=/tmp/package.json \
    npm install --global "pnpm@$(node -p "require('/tmp/package.json').devEngines.packageManager.version")"

# Compiles to dist/ with the devDependencies (Nest CLI, TypeScript).
FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm install --store-dir /var/cache/pnpm --frozen-lockfile
COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN pnpm run build

# Only what the app imports at run time. Optional packages stay: that is how
# a native dependency ships the binary of each platform.
FROM base AS prod-deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/var/cache/pnpm \
    pnpm install --store-dir /var/cache/pnpm --frozen-lockfile --prod

FROM node
# Read by the app and by its packages (JSON logs, OpenAPI off, in-memory auth
# stores refused). The rest of the environment comes from the platform.
ENV NODE_ENV=production
WORKDIR /app
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# package.json marks the code as ESM; drizzle/ is what the release step
# `node dist/database/migrate.cli.js` applies.
COPY package.json ./
COPY drizzle ./drizzle
# The unprivileged user of the official image.
USER node
# The default of PORT.
EXPOSE 3000
# Exec form and no pnpm in between: node is the process that receives SIGTERM.
CMD ["node", "dist/main.js"]
