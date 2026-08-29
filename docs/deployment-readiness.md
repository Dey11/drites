# Deployment readiness

## Current status

The Docker Compose application is deployed on the personal Coolify server. The framework and toolchain are current, the initial migration is applied to the authorized Neon database, and the recoverable Drites content is available through the deployed container.

The `drites.sdey.me` DNS and certificate are live. The deployed release replaces the broken Clerk client with database-backed Better Auth email-and-password sessions. Public-route, recovered-content, signup, sign-out, sign-in, session, and protected-route checks pass against production.

## Completed repository work

- [x] Upgrade to Next.js 16, React 19, Tailwind CSS 4, Prisma 7, Zod 4, and the current compatible support packages.
- [x] Pin pnpm 11.24.0, Node.js 24 selection, and approved dependency build scripts.
- [x] Use the standalone Next.js server output.
- [x] Replace the obsolete Next lint integration with a passing ESLint flat configuration.
- [x] Centralize and validate the `APP_URL` canonical origin.
- [x] Keep sitemap generation dynamic so a build cannot freeze an empty index.
- [x] Commit and apply the initial Prisma migration.
- [x] Enforce unique likes/bookmarks and cascading user/post cleanup.
- [x] Validate post, comment, and feedback payloads and surface contact failures.
- [x] Recover and independently verify the surviving Drites rows in the new database.
- [x] Add a non-root standalone runtime image and a gated one-shot migration service.
- [x] Build and health-check the production Compose stack against the authorized database.
- [x] Replace Clerk code, packages, webhooks, and environment requirements with Better Auth.
- [x] Preserve legacy user IDs while adding Better Auth session and credential tables.

## Remaining launch work

- [x] Create the Drites project/application on the resolved personal Coolify server.
- [x] Point `drites.sdey.me` at the personal Coolify server and issue a trusted certificate.
- [x] Store `BETTER_AUTH_SECRET` in Coolify and remove the three obsolete Clerk variables.
- [x] Deploy the owner-selected `main` commit and verify the Node.js 24 container build.
- [x] Deploy the Better Auth migration and complete the core signed-out and signed-in acceptance pass.
- [ ] Add transactional email before enabling verification and password reset.
- [ ] Confirm Neon backups/recovery policy and application log retention.
- [ ] Decide whether application-level rate limiting is needed for public feedback before announcing the site broadly.

## Production contract

### Runtime

- Node.js 24 in the pinned container base and pnpm 11.24.0 in the migration image
- A standalone Next.js server running as user `node` on internal port 3000
- HTTPS at `https://drites.sdey.me`
- Runtime access to the TLS PostgreSQL endpoint
- A successful one-shot `migrate` service before the web container starts

This application uses Server Components, Server Actions, Better Auth route handlers, and database-backed dynamic routes. It is not a static export.

### Required environment variables

| Variable             | Production source        | Notes                                                      |
| -------------------- | ------------------------ | ---------------------------------------------------------- |
| `BETTER_AUTH_SECRET` | Coolify secret           | Server-only; 32+ random characters; stable across releases |
| `DATABASE_URL`       | Authorized Neon database | Server-only; pooled TLS URL                                |
| `APP_URL`            | Coolify environment      | Exactly `https://drites.sdey.me`, without a trailing slash |

Keep secrets in Coolify, not in repository files, build output, or deployment notes.

### Version compatibility choices

The repository uses the newest mutually compatible stable toolchain, not every registry's numerically highest tag:

- TypeScript remains on 5.9 because the installed TypeScript ESLint toolchain does not yet support TypeScript 7.
- ESLint remains on 9 because Next.js 16's current plugin set does not declare ESLint 10 support.
- Prisma remains on stable 7; Prisma 8 is still published as a release candidate.

Revisit these pins as a coordinated upgrade, not as isolated version edits.

## Database release

Apply only committed migrations:

```bash
pnpm db:deploy
```

Never run `prisma migrate dev`, `prisma db push`, or reset commands against hosted data. The local `docker-compose.yaml` is not a deployment definition.

The initial migration has already been applied to the authorized new Neon database. The restored dataset was independently checked for its migration record, relation counts, post author, title, and body length. The old Vercel databases were read-only during recovery and remain unchanged.

## Better Auth release

Better Auth serves its endpoints under:

```text
https://drites.sdey.me/api/auth/*
```

Generate `BETTER_AUTH_SECRET` once, store it only in Coolify, and retain it across deployments. Confirm a signup creates one `User`, one credential `Account`, and one `Session`. The five recovered Clerk users remain locked because none had a password hash to migrate. Transfer the recovered post only after its owner identifies a new account explicitly.

## Acceptance checklist

### Build and process

- [x] `pnpm install --frozen-lockfile` succeeds with the pinned toolchain.
- [x] Prisma Client generation succeeds.
- [x] `pnpm lint` succeeds.
- [x] `pnpm typecheck` succeeds.
- [x] `pnpm format:check` succeeds.
- [x] `pnpm build` succeeds with production-equivalent configuration and database access.
- [x] The Coolify process answers `/robots.txt` through forced hostname resolution.
- [ ] The public HTTPS origin answers with a trusted certificate and survives a restart.

### Product

- [x] Public pages render without any external auth dependency.
- [x] A new user signs up and receives a Better Auth user, credential account, and session.
- [ ] A signed-in user can create, read, like, bookmark, comment on, and delete their post.
- [ ] A different user cannot delete that post.
- [ ] Repeated interaction requests do not create duplicate rows.
- [ ] Contact submissions report database failures instead of claiming success.
- [ ] Missing posts and profiles return the not-found response.
- [x] The recovered article renders under its historical author.

### Public web behavior

- [ ] Metadata, share URLs, sitemap entries, and robots output use the same HTTPS origin.
- [ ] `/sitemap.xml` contains the recovered post and no null/undefined profile paths.
- [x] `/api/auth/get-session` returns null signed out and a user signed in.
- [ ] Logs contain no credentials, session tokens, password hashes, or private payloads.
- [ ] The database has no public application-managed port.

## Rollback

Coolify can retain prior local images, but rolling application code back does not reverse a Prisma migration. Before a destructive migration, take and verify a database backup and write a migration-specific rollback plan. Prefer backward-compatible schema transitions across at least one release.

No deployment action is authorized by this document. The exact provider target and requested write must still be confirmed before changing hosted resources.
