# Coolify deployment handoff

This runbook is for the planned Drites application on the personal Coolify instance (“cooldash”) at `https://drites.sdey.me`. It records the intended settings; it does not authorize or perform deployment.

## Before touching Coolify

1. Confirm the exact personal Coolify base URL, project, environment, server, and application UUID/name. Do not use or modify an unrelated Coolify target.
2. Confirm which Git branch or commit should deploy. The application currently lives on the local modernization branch until it is intentionally pushed.
3. Prepare production Clerk publishable/secret keys and create the webhook only after the domain answers over HTTPS.
4. Confirm that the authorized Neon database is the intended production database and that its backup policy is acceptable.

## Application settings

Use a Git-backed **Nixpacks** Node server application, not a static site.

| Coolify field     | Value                                               |
| ----------------- | --------------------------------------------------- |
| Base directory    | `/`                                                 |
| Build pack        | Nixpacks                                            |
| Static site       | Disabled                                            |
| Install command   | `corepack enable && pnpm install --frozen-lockfile` |
| Build command     | `pnpm build`                                        |
| Start command     | `pnpm start`                                        |
| Ports exposes     | `3000`                                              |
| Domain            | `https://drites.sdey.me`                            |
| Health-check path | `/robots.txt`                                       |

Add `NIXPACKS_NODE_VERSION=24` as a build variable and confirm the resolved major in the deployment log. `.nvmrc` and `package.json` also record the repository's Node contract.

Next.js emits standalone-compatible output, but `pnpm start` remains the repository's supported process command. Do not enable Coolify's static-site option.

## Environment

Create these variables in Coolify without printing them in deployment logs:

| Variable                            | Build | Runtime | Value/source                                              |
| ----------------------------------- | ----- | ------- | --------------------------------------------------------- |
| `NIXPACKS_NODE_VERSION`             | Yes   | No      | `24`                                                      |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes   | Yes     | Production Clerk publishable key                          |
| `CLERK_SECRET_KEY`                  | Yes   | Yes     | Production Clerk secret key                               |
| `SIGNING_SECRET`                    | No    | Yes     | Production webhook signing secret                         |
| `DATABASE_URL`                      | Yes   | Yes     | Authorized Neon pooled TLS URL with `sslmode=verify-full` |
| `APP_URL`                           | Yes   | Yes     | `https://drites.sdey.me`                                  |

`APP_URL` is required at build time because metadata may be evaluated then. Prisma modules may also load during the build, so make `DATABASE_URL` available to the trusted builder. The stricter Neon `sslmode=verify-full` form has been connection-tested and avoids the upcoming `pg` SSL-mode semantic change. Keep all server credentials server-side at runtime.

## Migrations

The initial migration is already present in the target Neon database. Before any later deployment that contains a new migration, execute:

```bash
pnpm db:deploy
```

Coolify skips a pre-deployment command when there is no existing container, so do not rely on that hook for a brand-new database. For subsequent releases, a pre-deployment command can run the idempotent `pnpm db:deploy`; inspect its log and stop the release on failure. Do not use a post-deployment hook as the only migration gate because Coolify can mark deployment complete before that hook finishes.

## Domain and TLS

1. Point the `drites.sdey.me` DNS record to the personal Coolify server.
2. Enter the full `https://drites.sdey.me` FQDN in Coolify.
3. Wait for DNS validation and the Let's Encrypt certificate before configuring Clerk.
4. Verify HTTPS directly; do not accept a self-signed fallback as production-ready.

Coolify configures proxy routing and certificate renewal from the HTTPS domain. The application itself must still expose port 3000 and remain healthy.

## Clerk webhook

After HTTPS works, create:

```text
POST https://drites.sdey.me/api/webhooks
```

Subscribe to `user.created`, `user.updated`, and `user.deleted`. Store the endpoint's signing secret in Coolify, redeploy/restart if needed, then send a Clerk test event and inspect only status/error metadata—not the private payload.

## Release verification

1. Confirm install, Prisma generation, lint-independent Next build, and Node.js 24 in the build log.
2. Confirm `GET /robots.txt` returns 200 through HTTPS and the container remains healthy.
3. Check `/`, `/posts`, the recovered article, `/about`, `/contact-us`, and `/sitemap.xml` while signed out.
4. Verify canonical and Open Graph URLs use `https://drites.sdey.me`.
5. Sign in, confirm the mirrored database user, then create, like, bookmark, comment, and delete a temporary post.
6. Confirm another user cannot delete it and repeated interactions remain unique.
7. Submit feedback and inspect application/database errors without logging secrets.
8. Restart the application once and repeat the public health and recovered-article checks.

Record the deployed commit and the migration set after the pass. If a check fails, keep the domain private or roll the application image back; never reverse a database migration blindly.
