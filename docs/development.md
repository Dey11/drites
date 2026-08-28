# Local development

## Prerequisites

- Node.js 20 LTS
- pnpm 9
- Docker with Docker Compose
- A Clerk application for sign-in and webhook testing

The repository uses pnpm because `pnpm-lock.yaml` is the committed lockfile. Use pnpm 9 for now. pnpm 10 and 11 require an explicit dependency build-script policy, which the repository has not recorded yet.

## First run

```bash
pnpm install
cp example.env .env
docker compose up -d db
pnpm exec prisma db push
pnpm dev
```

The app runs at [http://localhost:3000](http://localhost:3000). The local PostgreSQL container exposes `localhost:5432` and stores its data in the `db_data` Docker volume.

The Compose credentials are development defaults. Do not reuse them in a hosted database.

## Environment variables

| Variable                            | Required                    | Browser-visible | Notes                                                                                   |
| ----------------------------------- | --------------------------- | --------------- | --------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes                         | Yes             | Clerk publishable key for the selected Clerk application                                |
| `CLERK_SECRET_KEY`                  | Yes                         | No              | Clerk server key                                                                        |
| `SIGNING_SECRET`                    | Yes for user sync           | No              | Signing secret for the Clerk webhook endpoint                                           |
| `DATABASE_URL`                      | Yes                         | No              | PostgreSQL URL consumed by Prisma                                                       |
| `NEXT_PUBLIC_APP_URL`               | Yes for correct share links | Yes             | Local value is `http://localhost:3000`; production must use the canonical public origin |

Use an ignored `.env` file so both Next.js and the Prisma CLI can read `DATABASE_URL`. Do not add real values to `example.env`.

## Clerk user synchronization

Authentication succeeds through Clerk, but application writes also require a matching row in the Prisma `User` table. `POST /api/webhooks` creates or updates that row.

Configure a Clerk webhook endpoint with these values:

- Endpoint: `https://<public-origin>/api/webhooks`
- Events: `user.created` and `user.updated`
- Signing secret: copy it into `SIGNING_SECRET`

For local testing, expose port 3000 through a trusted HTTPS tunnel and register the tunnel URL temporarily. Restart the development server after changing the signing secret.

The current handler does not process `user.deleted`. It also assumes at least one email address and expects the username to be available. These are recorded as launch work in [deployment readiness](deployment-readiness.md).

## Database workflow

The schema is in `prisma/schema.prisma`.

This repository has no committed migration yet. For a disposable local database, synchronize the schema with:

```bash
pnpm exec prisma db push
```

Before the first deployment, create the initial migration once and commit the generated `prisma/migrations` directory:

```bash
pnpm exec prisma migrate dev --name init
```

After migrations exist, use `prisma migrate dev` for local schema changes and `prisma migrate deploy` for hosted environments. Never use `db push` in production.

Useful local commands:

```bash
pnpm exec prisma generate
pnpm exec prisma studio
docker compose logs db
docker compose stop db
```

`docker compose stop db` keeps the local database volume. Removing the volume deletes local data and requires explicit intent.

## Quality checks

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm exec prettier --check .
pnpm build
```

`next.config.ts` currently allows production builds to continue past ESLint errors, so a green build does not replace a separate lint run.

Lint is currently red. The ESLint config references `eslint-plugin-n` and `eslint-plugin-check-file`, but neither package is installed. Existing source violations remain after that configuration issue. The deployment checklist tracks this as launch work.

No automated tests are configured. Until focused tests exist, manually verify behavior affected by a change:

1. Visit `/`, `/posts`, a post detail page, `/about`, and `/contact-us` while signed out.
2. Sign in and confirm the Clerk webhook has created the database user.
3. Create a Markdown post at `/create`.
4. Like, bookmark, and comment on the post.
5. Open `/profile/<username>` and check Posts, Likes, and Bookmarks.
6. Delete the post from its author's profile and confirm another user cannot delete it.
7. Submit the contact form and inspect the stored `Feedback` row.

## Current rough edges

- The landing page links its writer call to `/posts/create`, but the implemented route is `/create`.
- A profile exposes its likes and bookmarks to every visitor, not only its owner.
- Usernames are optional in the database even though profile URLs depend on them.
- The repository uses React 19 RC with React 18 type packages. Verify this combination before dependency upgrades or deployment.

These notes describe current behavior. They are not promises to preserve it.
