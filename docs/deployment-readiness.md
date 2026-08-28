# Deployment readiness

## Current status

Drites is not ready for a public production deployment yet. Type checking and production compilation pass, but lint does not. The repository also lacks a committed database migration. URL configuration, Clerk synchronization, sitemap generation, package-manager policy, and public-write hardening need attention.

This document is provider-neutral. Choosing a host later should not change the application's runtime contract.

## Launch blockers

- [ ] Choose the production provider, project, region, and owner.
- [ ] Choose one canonical public origin, including whether it uses `www`.
- [ ] Replace hardcoded origins in root metadata, post metadata, `robots.ts`, and `sitemap.ts` with one validated server configuration value.
- [ ] Prevent a successful build from publishing a sitemap without database-backed post and profile entries.
- [ ] Create and commit the initial Prisma migration.
- [ ] Provision PostgreSQL with backups, TLS, and a restricted application credential.
- [ ] Rotate the plaintext login that was previously published in the README if it belongs to an active account.
- [ ] Configure the production Clerk application and its `/api/webhooks` endpoint.
- [ ] Make webhook handling safe for duplicate, delayed, and deleted-user events.
- [ ] Add compound uniqueness for likes and bookmarks, then migrate existing data safely.
- [ ] Add validation, rate limiting, and a clear failure state to the public contact form.
- [ ] Resolve the React RC and React type-package mismatch or verify and record why it is safe.
- [ ] Pin the pnpm version and record approved dependency build scripts before using pnpm 10 or 11 in deployment.
- [ ] Fix the missing ESLint plugins and existing lint violations.
- [ ] Run a production build with production-equivalent environment variables and database access.
- [ ] Complete the signed-out and signed-in manual acceptance pass.

## Production contract

### Runtime

- A Node.js server capable of running `next start`
- A build stage that runs `pnpm install`, Prisma Client generation, and `pnpm build`
- The repository's pinned pnpm version and dependency build-script policy
- HTTPS at the canonical public origin
- Network access from the build and application runtimes to PostgreSQL when the sitemap remains build-time generated
- Network access from the application runtime to Clerk

The application uses Server Components, Server Actions, Clerk middleware, webhooks, and database-backed dynamic routes. Treat it as a Node.js application, not a static export.

### Required environment variables

| Variable                            | Production source            | Notes                                                  |
| ----------------------------------- | ---------------------------- | ------------------------------------------------------ |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Production Clerk application | Public by design                                       |
| `CLERK_SECRET_KEY`                  | Secret manager               | Server only                                            |
| `SIGNING_SECRET`                    | Production Clerk webhook     | Server only; rotate if exposed                         |
| `DATABASE_URL`                      | Managed PostgreSQL provider  | Server only; require TLS when the provider supports it |
| `NEXT_PUBLIC_APP_URL`               | Canonical public origin      | No trailing slash                                      |

Set secrets through the host's secret manager. Do not commit `.env`, copy production values into build logs, or use the local Compose password.

### Database release

The production release must apply committed migrations with:

```bash
pnpm exec prisma migrate deploy
```

Run migrations as a controlled release step, once per deployment. Do not run `prisma migrate dev` or `prisma db push` against production.

The current `docker-compose.yaml` runs `postgres:latest` with public development credentials and a host port. It is only for local work.

### Clerk release

Create the production endpoint at:

```text
https://<canonical-public-origin>/api/webhooks
```

Subscribe it to the events the code handles. At minimum, the current code needs `user.created` and `user.updated`. Add and test `user.deleted` before launch if deleting a Clerk user should remove or anonymize application data.

Confirm that a new production sign-up produces one Prisma `User` row before accepting post or interaction writes.

## Recommended release order

1. Finish the code-level blockers above and commit the migration.
2. Run local quality checks and the manual product pass.
3. Provision an empty staging database and a staging Clerk application.
4. Deploy to a non-production URL and apply migrations.
5. Test Clerk delivery, sign-up, publishing, interactions, deletion, feedback, metadata, sitemap, and robots output.
6. Review application logs for leaked payloads, secrets, database errors, and webhook retries.
7. Configure the production database, Clerk application, environment, and canonical domain.
8. Deploy production, apply migrations once, then repeat the smoke pass.
9. Confirm backups, error monitoring, and an owner for Clerk and database incidents.

## Acceptance checklist

### Build and process

- [ ] `pnpm install --frozen-lockfile` succeeds on the deployment runtime.
- [ ] `pnpm exec prisma generate` succeeds.
- [ ] `pnpm lint` succeeds without relying on the build's lint bypass.
- [ ] `pnpm exec tsc --noEmit` succeeds.
- [ ] `pnpm exec prettier --check .` succeeds.
- [ ] `pnpm build` succeeds with production-equivalent environment variables.
- [ ] `pnpm start` answers health checks and survives a process restart.

### Product

- [ ] Public pages render without a Clerk session.
- [ ] A new user signs up and reaches a profile with a usable username.
- [ ] A signed-in user can create, read, like, bookmark, comment on, and delete their own post.
- [ ] A different user cannot delete that post.
- [ ] Duplicate interaction requests do not create duplicate rows.
- [ ] Contact submissions report database failures instead of claiming success.
- [ ] Missing posts and profiles return the intended not-found response.

### Public web behavior

- [ ] Canonical metadata, Open Graph URLs, copied share URLs, sitemap entries, and robots output use the same HTTPS origin.
- [ ] `/sitemap.xml` contains valid post and profile URLs and does not emit `/profile/null` or `/profile/undefined`.
- [ ] The Clerk webhook rejects invalid signatures and accepts production events.
- [ ] Logs do not contain webhook bodies, secrets, credentials, or private user data.
- [ ] The database is not exposed on a public host port.

## Rollback notes

Keep application and schema changes backward-compatible across one release whenever practical. Before a destructive migration, take a verified backup and write a specific rollback plan. Rolling back application code does not automatically reverse a Prisma migration.

No deployment action is authorized by this document. The provider, target project, and requested action must be named explicitly before creating or changing hosted resources.

## Verified baseline

These checks were run on 2026-08-28 without changing application source:

- `tsc --noEmit` passed.
- Prettier passed for the documentation files.
- `next build` compiled successfully with fake local configuration.
- The build logged that PostgreSQL was unreachable, then completed with a static sitemap that omitted post and profile entries.
- Lint failed because the configured `n` and `check-file` plugins are missing. It also found existing source violations.
- pnpm 11 installed packages and generated Prisma Client, then returned its ignored-builds error because the repository has no dependency build-script approval policy.

This baseline proves that the application compiles. It does not prove that the current repository can complete a clean production install or produce a correct database-backed sitemap.
