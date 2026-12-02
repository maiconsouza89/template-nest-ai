# Production image. Build: `docker build -t template-nest-ai .`
# The exact version is what Dependabot bumps; keep its major equal to .nvmrc.
FROM node:26.14.0-slim AS base
WORKDIR /app

# Compiles to dist/ with the devDependencies (Nest CLI, TypeScript).
FROM base AS build
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund
COPY nest-cli.json tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build

# Only what the app imports at run time. Optional packages stay: that is how
# a native dependency ships the binary of each platform.
FROM base AS prod-deps
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --omit=dev --no-audit --no-fund

FROM base
# Read by the app and by its packages (JSON logs, OpenAPI off, in-memory auth
# stores refused). The rest of the environment comes from the platform.
ENV NODE_ENV=production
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
# Exec form and no npm in between: node is the process that receives SIGTERM.
CMD ["node", "dist/main.js"]
