# Local development

## Prerequisites

- Node.js 24
- Corepack and pnpm 11.24.0
- Docker with Docker Compose
- A Clerk application for sign-in and webhook testing

`package.json` pins pnpm and the supported Node range. `pnpm-workspace.yaml` records the dependencies permitted to run install-time build scripts.

## First run

```bash
corepack enable
pnpm install --frozen-lockfile
cp example.env .env
docker compose up -d db
pnpm db:deploy
pnpm dev
```

The app runs at [http://localhost:3000](http://localhost:3000). PostgreSQL listens on `localhost:5432` and persists in the `db_data` Docker volume. These credentials are disposable development defaults; never reuse them for a hosted database.

## Environment variables

| Variable                            | Required          | Browser-visible | Notes                                                                   |
| ----------------------------------- | ----------------- | --------------- | ----------------------------------------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes               | Yes             | Publishable key for the selected Clerk application                      |
| `CLERK_SECRET_KEY`                  | Yes               | No              | Clerk server key                                                        |
| `SIGNING_SECRET`                    | For user sync     | No              | Signing secret for `POST /api/webhooks`                                 |
| `DATABASE_URL`                      | Yes               | No              | PostgreSQL URL; hosted connections must use TLS                         |
| `APP_URL`                           | Outside local dev | No              | Canonical origin; local development defaults to `http://localhost:3000` |

Both Next.js and the Prisma CLI load an ignored `.env`. Never add real values to `example.env`.

## Clerk user synchronization

Clerk authenticates a visitor, while the local `User` row anchors posts and interactions. Configure this signed endpoint:

- Endpoint: `https://<public-origin>/api/webhooks`
- Events: `user.created`, `user.updated`, and `user.deleted`
- Signing secret: store it in `SIGNING_SECRET`

The handler verifies the raw request with Svix, upserts creates and updates, and deletes the mirrored user on `user.deleted`. Database cascades remove that user's posts and interactions. For local testing, expose port 3000 through a trusted HTTPS tunnel and temporarily register its URL.

## Database workflow

The schema is in `prisma/schema.prisma`, CLI configuration is in `prisma.config.ts`, and committed migrations are in `prisma/migrations`.

Apply the existing migration set without creating a new migration:

```bash
pnpm db:deploy
```

When intentionally changing the schema locally:

```bash
pnpm exec prisma migrate dev --name describe_the_change
pnpm db:generate
```

Commit the schema and migration together. Hosted releases use only `pnpm db:deploy`; never use `migrate dev` or `db push` against hosted data.

Useful local commands:

```bash
pnpm db:generate
pnpm exec prisma studio
docker compose logs db
docker compose stop db
```

Stopping Compose keeps `db_data`. Removing that volume deletes local data and requires explicit intent.

## Quality checks

```bash
pnpm lint
pnpm typecheck
pnpm format:check
pnpm build
```

There is no automated test suite yet. Manually verify any affected path:

1. Visit `/`, `/posts`, an article, `/about`, and `/contact-us` while signed out.
2. Sign in and confirm the Clerk webhook creates the database user.
3. Create a Markdown post at `/create`.
4. Like, bookmark, and comment on it; repeated like/bookmark requests must not create duplicates.
5. Check Posts, Likes, and Bookmarks at `/profile/<username>`.
6. Confirm only the author sees the delete control and that server authorization rejects another user.
7. Delete the post and submit the contact form, including one forced error path.
8. Check `/robots.txt` and `/sitemap.xml` against the configured `APP_URL`.

## Known product constraints

- Profile likes and bookmarks are public.
- Post URLs use database cuid values despite the route parameter being named `slug`.
- Usernames are optional because Clerk may not supply one; profile links are emitted only when a username exists.
- Public feedback is validated but has no application-level rate limiter. Add one if abuse becomes material.
