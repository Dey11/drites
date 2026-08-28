# Drites

Drites is a community publishing application for writing Markdown posts, reading public articles, and interacting through likes, bookmarks, and comments. It uses Next.js App Router for the web application, Clerk for authentication, and PostgreSQL through Prisma for application data.

The project is being prepared for its first public deployment. Read [deployment readiness](docs/deployment-readiness.md) before choosing a host or connecting a production database.

## What the application does

- Publishes a public landing page, post feed, article pages, profiles, and contact form.
- Lets signed-in users create and delete their own posts.
- Lets signed-in users like, bookmark, and comment on posts.
- Renders post content as Markdown.
- Mirrors Clerk users into PostgreSQL through a signed webhook.
- Generates metadata, `robots.txt`, and a database-backed sitemap.

## Stack

- Next.js 15.2 with React 19 RC and TypeScript
- Tailwind CSS 3 with shadcn/ui-compatible components
- Clerk authentication
- Prisma 6 and PostgreSQL
- pnpm, as recorded by `pnpm-lock.yaml`

## Run it locally

Use Node.js 20 LTS, pnpm 9, Docker, and Docker Compose. The repository still needs an explicit pnpm build-script policy before moving to pnpm 10 or 11.

```bash
git clone https://github.com/Dey11/drites.git
cd drites
pnpm install
cp example.env .env
docker compose up -d db
pnpm exec prisma db push
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

`prisma db push` is only the current local bootstrap because this repository does not yet contain a committed migration. Create and commit an initial migration before production deployment. See [local development](docs/development.md) for Clerk webhook setup, environment details, and database commands.

## Environment

| Variable                            | Used for                                          |
| ----------------------------------- | ------------------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk client configuration                        |
| `CLERK_SECRET_KEY`                  | Clerk server authentication                       |
| `SIGNING_SECRET`                    | Verification of Clerk webhooks at `/api/webhooks` |
| `DATABASE_URL`                      | PostgreSQL connection used by Prisma              |
| `NEXT_PUBLIC_APP_URL`               | Absolute post URLs copied by the share control    |

Copy `example.env` to `.env` for local development. Never commit a populated environment file.

## Documentation

- [Documentation index](docs/README.md)
- [Local development](docs/development.md)
- [Architecture](docs/architecture.md)
- [Deployment readiness](docs/deployment-readiness.md)
- [Maintainer instructions](AGENTS.md)

## Verification

The repository currently exposes these checks:

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm exec prettier --check .
pnpm build
```

Type checking and the production compilation currently pass. Lint is not green, and the build can emit an incomplete sitemap when PostgreSQL is unavailable. See the verified baseline in [deployment readiness](docs/deployment-readiness.md). There is no automated test suite yet.
