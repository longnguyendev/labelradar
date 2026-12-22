FROM node:24-bookworm-slim AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable \
  && corepack prepare pnpm@10.34.5 --activate \
  && apt-get update -y \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN pnpm install --frozen-lockfile

FROM deps AS build
COPY . .
RUN pnpm --filter api exec prisma generate \
  && pnpm --filter api build \
  && pnpm --filter api exec tsc -p tsconfig.seed.json \
  && pnpm --filter web build

FROM build AS production
RUN rm -rf node_modules apps/api/node_modules apps/web/node_modules \
  && CI=true pnpm install --prod --frozen-lockfile \
  && pnpm --filter api exec prisma generate

FROM base AS runner
ENV NODE_ENV=production
ENV PORT=3000
ENV API_PORT=4000

WORKDIR /app
COPY --from=production /app /app

# Deployment image does not ship package managers; they bring their own
# dependency trees and attack surface that the application never uses at runtime.
RUN rm -rf /usr/local/lib/node_modules/npm \
  /usr/local/lib/node_modules/corepack \
  /usr/local/bin/npm \
  /usr/local/bin/npx \
  /usr/local/bin/corepack \
  /usr/local/bin/pnpm \
  /usr/local/bin/yarn \
  /opt/yarn* \
  /root/.cache/node/corepack \
  /pnpm

EXPOSE 3000
HEALTHCHECK --interval=20s --timeout=5s --start-period=40s --retries=5 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "scripts/start.mjs"]
