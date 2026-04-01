# Multi-stage Dockerfile for WipeCord
# Supports two targets: web (nginx) and cli (node)

# ── Stage 1: Base ────────────────────────────────────────────
FROM node:22-slim AS base
RUN corepack enable pnpm
WORKDIR /app

# ── Stage 2: Dependencies ───────────────────────────────────
FROM base AS deps
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/core/package.json packages/core/
COPY packages/cli/package.json packages/cli/
COPY packages/web/package.json packages/web/
RUN pnpm install --frozen-lockfile

# ── Stage 3: Build ──────────────────────────────────────────
FROM deps AS build
COPY tsconfig.base.json eslint.config.js ./
COPY packages/core/ packages/core/
COPY packages/cli/ packages/cli/
COPY packages/web/ packages/web/

# Build all packages
RUN pnpm build:core && pnpm build:cli && pnpm build:web

# ── Target: CLI ─────────────────────────────────────────────
FROM base AS cli
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/packages/core/node_modules ./packages/core/node_modules
COPY --from=deps /app/packages/cli/node_modules ./packages/cli/node_modules
COPY --from=build /app/packages/core/dist ./packages/core/dist
COPY --from=build /app/packages/cli/dist ./packages/cli/dist
COPY --from=build /app/packages/core/package.json ./packages/core/
COPY --from=build /app/packages/cli/package.json ./packages/cli/
COPY --from=build /app/package.json ./
COPY --from=build /app/pnpm-workspace.yaml ./

ENTRYPOINT ["node", "packages/cli/dist/index.js"]

# ── Target: Web (nginx) ────────────────────────────────────
FROM nginx:alpine AS web
COPY --from=build /app/packages/web/dist /usr/share/nginx/html
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
