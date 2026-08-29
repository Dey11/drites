# Deployment readiness

## Current status

The Docker Compose application is deployed and healthy on the personal Coolify server. The framework and toolchain are current, lint/type/build checks pass, the initial migration is applied to the authorized Neon database, and the recoverable Drites content is available through the deployed container.

Public launch still depends on the `drites.sdey.me` DNS record, trusted certificate issuance, repair or migration of Clerk's dead `drites.site` custom-domain records, and a signed-in acceptance pass.

## Completed repository work

- [x] Upgrade to Next.js 16, React 19, Tailwind CSS 4, Clerk 7, Prisma 7, Zod 4, and the current compatible support packages.
- [x] Pin pnpm 11.24.0, Node.js 24 selection, and approved dependency build scripts.
- [x] Replace Next middleware with `src/proxy.ts` and use the standalone server output.
- [x] Replace the obsolete Next lint integration with a passing ESLint flat configuration.
- [x] Centralize and validate the `APP_URL` canonical origin.
- [x] Keep sitemap generation dynamic so a build cannot freeze an empty index.
- [x] Commit and apply the initial Prisma migration.
- [x] Enforce unique likes/bookmarks and cascading user/post cleanup.
- [x] Make Clerk user create/update handling idempotent and handle deletion.
- [x] Validate post, comment, and feedback payloads and surface contact failures.
- [x] Recover and independently verify the surviving Drites rows in the new database.
- [x] Add a non-root standalone runtime image and a gated one-shot migration service.
- [x] Build and health-check the production Compose stack against the authorized database.

## Remaining launch work

- [x] Create the Drites project/application on the resolved personal Coolify server.
- [ ] Point the `drites.sdey.me` DNS record at the personal Coolify server.
- [ ] Repair the historical Clerk custom domain or migrate Clerk to the final domain.
- [ ] Configure and test the signed Clerk webhook for the final domain.
- [x] Store the authorized Neon connection and historical Drites Clerk credentials in Coolify.
- [x] Deploy the owner-selected `main` commit and verify the Node.js 24 container build.
- [ ] Complete the signed-out and signed-in product acceptance pass.
- [ ] Confirm Neon backups/recovery policy and application log retention.
- [ ] Decide whether application-level rate limiting is needed for public feedback before announcing the site broadly.

## Production contract

### Runtime

- Node.js 24 in the pinned container base and pnpm 11.24.0 in the migration image
- A standalone Next.js server running as user `node` on internal port 3000
- HTTPS at `https://drites.sdey.me`
- Runtime access to Clerk and the TLS PostgreSQL endpoint
- A successful one-shot `migrate` service before the web container starts

This application uses Server Components, Server Actions, Clerk proxying, webhooks, and database-backed dynamic routes. It is not a static export.

### Required environment variables

| Variable                            | Production source            | Notes                                                      |
| ----------------------------------- | ---------------------------- | ---------------------------------------------------------- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Production Clerk application | Public by design; needed during build and runtime          |
| `CLERK_SECRET_KEY`                  | Coolify secret               | Server-only; needed during build and runtime               |
| `SIGNING_SECRET`                    | Production Clerk webhook     | Server-only; runtime                                       |
| `DATABASE_URL`                      | Authorized Neon database     | Server-only; pooled URL with `sslmode=verify-full`         |
| `APP_URL`                           | Coolify environment          | Exactly `https://drites.sdey.me`, without a trailing slash |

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

## Clerk release

Create the production endpoint:

```text
https://drites.sdey.me/api/webhooks
```

Subscribe to `user.created`, `user.updated`, and `user.deleted`, then store its signing secret as `SIGNING_SECRET`. Before accepting writes, confirm a new production sign-up creates exactly one Prisma `User` row and an update changes that same row.

The recovered author ID belongs to the historical Clerk application. If production uses a different Clerk application, reconcile that author deliberately before attempting to manage the recovered post as the new account.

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

- [ ] Public pages render without a Clerk session.
- [ ] A new user signs up and receives a mirrored profile.
- [ ] A signed-in user can create, read, like, bookmark, comment on, and delete their post.
- [ ] A different user cannot delete that post.
- [ ] Repeated interaction requests do not create duplicate rows.
- [ ] Contact submissions report database failures instead of claiming success.
- [ ] Missing posts and profiles return the not-found response.
- [ ] The recovered article renders under its historical author.

### Public web behavior

- [ ] Metadata, share URLs, sitemap entries, and robots output use the same HTTPS origin.
- [ ] `/sitemap.xml` contains the recovered post and no null/undefined profile paths.
- [ ] Invalid webhook signatures are rejected and production events are accepted.
- [ ] Logs contain no webhook bodies, credentials, or private payloads.
- [ ] The database has no public application-managed port.

## Rollback

Coolify can retain prior local images, but rolling application code back does not reverse a Prisma migration. Before a destructive migration, take and verify a database backup and write a migration-specific rollback plan. Prefer backward-compatible schema transitions across at least one release.

No deployment action is authorized by this document. The exact provider target and requested write must still be confirmed before changing hosted resources.
