# syntax=docker/dockerfile:1.7

ARG NODE_VERSION=24.18.0-alpine

FROM node:${NODE_VERSION} AS base

ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
ENV COREPACK_HOME=/corepack
ENV NEXT_TELEMETRY_DISABLED=1

RUN mkdir -p "$COREPACK_HOME" \
    && corepack enable \
    && corepack prepare pnpm@11.24.0 --activate \
    && chmod -R a+rX "$COREPACK_HOME"

WORKDIR /app

FROM base AS dependencies

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml prisma.config.ts ./
COPY prisma ./prisma

RUN --mount=type=cache,id=pnpm-store,target=/pnpm/store \
    DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build \
    pnpm install --frozen-lockfile

FROM dependencies AS builder

ARG APP_URL
ARG NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY

ENV APP_URL=$APP_URL
ENV NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=$NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY

COPY . .

RUN test -n "$APP_URL" && test -n "$NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY"
RUN pnpm build

FROM dependencies AS migration

ENV NODE_ENV=production
ENV HOME=/tmp

USER node

CMD ["pnpm", "db:deploy"]

FROM node:${NODE_VERSION} AS runtime

ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
ENV HOME=/tmp
ENV NEXT_TELEMETRY_DISABLED=1

WORKDIR /app

COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/robots.txt').then(response => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"]

CMD ["node", "server.js"]
