# Coolify deployment runbook

This runbook covers Drites on the personal Coolify instance at `https://drites.sdey.me`. The source of truth is the Git-backed Docker Compose definition in `docker-compose.coolify.yaml`.

## Target

| Setting          | Value                                      |
| ---------------- | ------------------------------------------ |
| Repository       | `Dey11/drites`                             |
| Branch           | `main`                                     |
| Deployed commit  | `b9694eafef6e90f4e463b030806e6bd09328b252` |
| Application UUID | `wvn4soku68zbpycilhoy3pax`                 |
| Git source       | `dey-app` GitHub App                       |
| Build pack       | Docker Compose                             |
| Compose location | `/docker-compose.coolify.yaml`             |
| Server           | Personal Coolify `localhost` server        |
| Environment      | `production`                               |
| Web service      | `app`                                      |
| Internal port    | `3000`                                     |
| Public origin    | `https://drites.sdey.me`                   |

The public service domain must target the internal container port, so Coolify's Compose domain value is `https://drites.sdey.me:3000`. The browser-facing URL remains the normal HTTPS origin without `:3000`; Coolify's proxy terminates TLS and forwards to port 3000 inside the Compose network.

## Container design

The multi-stage `Dockerfile` produces two targets:

- `migration` contains the pinned pnpm and Prisma CLI needed for `prisma migrate deploy`.
- `runtime` contains the standalone Next.js server and runs as the image's unprivileged `node` user.

Compose starts `migrate` once and starts `app` only after migration exits successfully. The app exposes port 3000 to Coolify's private network without publishing a host port. Its image-level health check requests `/robots.txt` every 30 seconds.

Image builds receive only `APP_URL`. The database URL and Better Auth secret enter containers at runtime and are not required during image construction.

## Environment

Coolify must store these Compose variables:

| Variable             | Source                                           |
| -------------------- | ------------------------------------------------ |
| `APP_URL`            | `https://drites.sdey.me`                         |
| `DATABASE_URL`       | Authorized Neon pooled TLS URL                   |
| `BETTER_AUTH_SECRET` | One stable value generated with 32+ random bytes |

The Compose `${VARIABLE:?message}` form makes every value mandatory. Keep both server-side secrets out of source, image build arguments, and logs. Rotating `BETTER_AUTH_SECRET` invalidates active sessions.

## Local packaging check

With an ignored environment file loaded, run:

```bash
docker compose -f docker-compose.coolify.yaml config --quiet
docker compose -f docker-compose.coolify.yaml build app migrate
docker compose -f docker-compose.coolify.yaml up -d
docker compose -f docker-compose.coolify.yaml ps -a
```

Expected state: `migrate` exits 0 and `app` becomes healthy. Inspect endpoints from inside the private network, then remove only this task's local stack with `docker compose -f docker-compose.coolify.yaml down`.

## Domain and DNS

Coolify can deploy and health-check the container before public DNS exists, but Let's Encrypt cannot issue the final certificate until the hostname resolves to the server.

1. Add the `app` service domain `https://drites.sdey.me:3000` in Coolify.
2. Add the required `drites` DNS record at the DNS provider for `sdey.me`.
3. Wait for public resolution, then redeploy or restart proxy configuration if certificate issuance does not begin automatically.
4. Verify that the certificate covers `drites.sdey.me`; a self-signed fallback is not production-ready.

Do not proxy the database or publish port 3000 through DNS. DNS points only the hostname at Coolify's public ingress.

The wildcard CNAME for `sdey.me` resolves `drites.sdey.me` through `cooldash.xyz` to `144.24.2.197`. An explicit `drites` CNAME is optional. Coolify owns the valid Let's Encrypt certificate for the application hostname.

## Current deployment state

The pre-migration Coolify release reports `running:healthy`. DNS, TLS, public routes, the recovered article, and the database are reachable. The Clerk client embedded in that release fails after hydration because its former custom domain is gone. The Better Auth replacement is the pending release.

The Better Auth release removes all Clerk DNS, webhook, and runtime dependencies. After deploying it, delete `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, and `SIGNING_SECRET` from this Coolify application. Do not delete `DATABASE_URL` or `APP_URL`.

## Release verification

1. Confirm the deployment uses the intended `main` commit and Node.js 24 base image.
2. Confirm `migrate` exits 0 and the `app` container reports healthy.
3. Check `/`, `/posts`, the recovered article, `/about`, `/contact-us`, `/robots.txt`, and `/sitemap.xml`.
4. Confirm canonical and Open Graph URLs use `https://drites.sdey.me`.
5. Create an email-and-password account, sign out, sign back in, then complete a create, like, bookmark, comment, and delete pass.
6. Confirm another account cannot delete the post and retries do not duplicate interactions.
7. Restart the Compose application once and repeat the public health and recovered-article checks.

Rolling application code back does not reverse a Prisma migration. Back up the database and write a migration-specific rollback procedure before any destructive schema change.
