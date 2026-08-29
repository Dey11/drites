# Drites

Drites is a small community publishing application for Markdown posts. Readers can browse articles and profiles; signed-in writers can publish, like, bookmark, comment, and manage their own posts. Next.js owns the web and server layers, Clerk owns identity, and PostgreSQL stores application data through Prisma.

The application is deployed as a healthy Docker Compose workload on the personal Coolify instance. Public access at `https://drites.sdey.me` is pending its DNS record and trusted certificate. See the [Coolify runbook](docs/coolify-deployment.md).

## Stack

- Next.js 16 and React 19 with TypeScript
- Tailwind CSS 4 with shadcn/ui-compatible primitives
- Clerk 7 authentication and signed user webhooks
- Prisma 7 with PostgreSQL and the `pg` driver adapter
- pnpm 11 on Node.js 24

## Run locally

Use Node.js 24, Corepack, Docker, and Docker Compose.

```bash
corepack enable
pnpm install --frozen-lockfile
cp example.env .env
docker compose up -d db
pnpm db:deploy
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The initial migration creates the local schema. Use `prisma migrate dev` only when intentionally changing that schema; never use `db push` against a hosted database.

## Environment

| Variable                            | Purpose                                           |
| ----------------------------------- | ------------------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk browser configuration                       |
| `CLERK_SECRET_KEY`                  | Clerk server authentication                       |
| `SIGNING_SECRET`                    | Clerk webhook verification at `/api/webhooks`     |
| `DATABASE_URL`                      | TLS PostgreSQL connection used by Prisma          |
| `APP_URL`                           | Canonical public origin, without a trailing slash |

Copy `example.env` to an ignored `.env` file. Never commit populated environment files or credentials.

## Commands

```bash
pnpm dev          # local development
pnpm build        # production build
pnpm start        # production server on port 3000
pnpm lint         # ESLint
pnpm typecheck    # TypeScript
pnpm format:check # Prettier
pnpm db:migrate   # create/apply a development migration
pnpm db:deploy    # apply committed migrations
```

Production packaging lives in `Dockerfile` and `docker-compose.coolify.yaml`. The existing `docker-compose.yaml` remains a local PostgreSQL helper.

There is no automated test suite yet. The required manual product pass is documented in [local development](docs/development.md).

## Documentation

- [Documentation index](docs/README.md)
- [Local development](docs/development.md)
- [Architecture](docs/architecture.md)
- [Deployment readiness](docs/deployment-readiness.md)
- [Coolify deployment](docs/coolify-deployment.md)
- [Maintainer instructions](AGENTS.md)
