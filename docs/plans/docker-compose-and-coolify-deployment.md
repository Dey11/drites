# Docker Compose and Coolify deployment

## Goal

Package Drites as a production Docker Compose application, deploy the verified `main` commit to the personal Coolify server, and attach `https://drites.sdey.me` so the remaining DNS change is explicit.

## Context

Drites already emits Next.js standalone output and uses an external Neon database. The root `docker-compose.yaml` is a local PostgreSQL helper, not a production definition. The personal Coolify server has no Drites project or application yet.

## Scope

- Add a multi-stage production Dockerfile.
- Add a Coolify-specific Compose definition with migration and application services.
- Keep the local PostgreSQL Compose workflow separate.
- Build and exercise the production image with the rootless local Docker daemon.
- Fast-forward and push `main` after the user explicitly selected that branch.
- Create the Drites Coolify project/application, configure its secrets and domain, deploy, and inspect its status and logs.
- Report the exact DNS record required for `drites.sdey.me`.

## Non-goals

- Hosting PostgreSQL inside Coolify.
- Changing the recovered Neon data except through committed migrations.
- Changing nameservers or editing DNS without a separate explicit request.
- Changing unrelated Coolify projects, servers, or applications.
- Redesigning the interface.

## Constraints

- Build images with Node.js 24 and pnpm 11.24.0.
- Run the web process as a non-root user.
- Do not publish the application's port directly on the host; Coolify owns ingress.
- Require all runtime secrets through Compose variables and never place values in source, image layers, or logs.
- Run `prisma migrate deploy` before the web service starts.
- Use the authorized Neon database and the previously authorized Vercel/Coolify credential scopes only.

## Chosen architecture

`Dockerfile` has shared dependency and build stages, a migration target with Prisma CLI access, and a small standalone Next.js runtime target. `docker-compose.coolify.yaml` starts the migration target once and gates the application on its successful completion. The application exposes only container port 3000 and supplies a process-level health check.

Next.js production builds receive only the public origin and Clerk publishable key as build arguments. Prisma uses a non-routable placeholder only during Next's production-build phase so the real database credential stays out of image construction. Runtime and migration containers still fail closed when `DATABASE_URL` is missing.

## Alternatives considered

- Replace the local Compose file. Rejected because local PostgreSQL and hosted application orchestration have different responsibilities.
- Run migrations during the image build. Rejected because builds should not mutate databases or require database credentials.
- Run migrations inside the web entrypoint. Rejected because it couples every process restart to schema work and handles multi-instance releases poorly.
- Bundle full development dependencies into the runtime container. Rejected because the migration target can own Prisma CLI while the web target stays small.

## Validation

- Compose configuration resolves with required variables and contains no secret values.
- The migration target exits successfully against the authorized database.
- The application image builds without `DATABASE_URL`.
- The local container becomes healthy and serves `/robots.txt`, `/posts`, and the recovered article.
- Existing lint, type, format, peer, and production build checks remain green.
- Coolify reports the deployed application healthy before DNS is requested.
- The deployed commit and application UUID are recorded without exposing credentials.

## Risks

- Coolify cannot issue a trusted certificate until public DNS points at its server.
- Historical Clerk credentials may not be suitable for the final domain; Clerk redirects and webhook delivery need a live-domain pass.
- Coolify Compose parsing may rewrite service metadata. Inspect the rendered definition before accepting deployment.
- The recovered post author belongs to the historical Clerk application and may need reconciliation if Clerk changes.

## Current status

Deployment complete on 2026-08-29 at commit `b9694eafef6e90f4e463b030806e6bd09328b252`. Coolify application `wvn4soku68zbpycilhoy3pax` reports `running:healthy`; migrations completed and forced-hostname checks passed for the public feed, recovered article, sitemap, and robots output.

The first queued build was cancelled after inspection showed Coolify injecting runtime secrets as Docker build arguments. Build-argument injection was disabled, the replacement deployment ran without that injection and without build cache, and normal cache use was restored afterward. Auto-deploy remains disabled.

DNS and trusted TLS became live later on 2026-08-29 through the existing `*.sdey.me` CNAME. The historical Clerk client then failed during browser hydration because its `drites.site` host no longer resolved. The follow-up [Clerk to Better Auth migration](clerk-to-better-auth-migration.md) replaces that auth dependency; this plan remains the record of the initial container and Coolify deployment.
