# Drites — AGENTS.md

Drites is a public Markdown publishing application for readers and writers. Next.js App Router owns the web and server layers, Clerk owns identity, and Prisma persists the application user mirror, posts, and interactions in PostgreSQL.

## Non-Negotiable Core Principles

- Treat Clerk as the source of authentication truth. Treat the Prisma `User` row as the application profile and relation anchor.
- Keep authenticated writes on the server. Validate untrusted input, then check identity and resource ownership before changing user-owned data.
- Manage every hosted schema change with a committed Prisma migration. Never use `prisma db push` against hosted data.
- Keep credentials server-only. Only Clerk's intentionally public publishable key may be exposed to browser code.
- Derive metadata, sitemap entries, robots output, and share links from the validated `APP_URL` origin.
- Preserve the simple App Router architecture: Server Components read, Server Actions write, and Client Components own browser interaction.

## Note

User instructions take precedence over this file. Keep changes inside the requested scope, protect hosted data and active services, and prefer a clear boundary over a compatibility patch. Deployment, DNS, and provider changes require explicit authorization for the exact target.

This root file is the canonical project instruction file. Do not create provider-specific instruction copies with conflicting rules.

## Project Glossary

- **Drites user:** A Clerk identity mirrored into the Prisma `User` model by webhook.
- **Post:** A Markdown document stored in PostgreSQL. Existing routes call its cuid identifier a `slug`.
- **Interaction:** A like, bookmark, or comment attached to one post and user.
- **Feedback:** A public contact-form submission stored in PostgreSQL.
- **Public origin:** The canonical scheme and host configured through `APP_URL`.
- **Clerk webhook:** `POST /api/webhooks`, handling `user.created`, `user.updated`, and `user.deleted`.

## Development & Execution Rules

### Toolchain and commands

- Use pnpm 11.24.0 because `package.json` and `pnpm-lock.yaml` pin it. The dependency build-script approvals live in `pnpm-workspace.yaml`.
- Use Node.js 24 for local and hosted builds. The supported engine range is recorded in `package.json`; do not use Node.js 26 with Prisma 7.
- Install with `pnpm install --frozen-lockfile`.
- Run the app with `pnpm dev`; build with `pnpm build`; serve with `pnpm start`.
- Run `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, and `pnpm build` before release.
- No automated test runner is configured. Add focused tests for meaningful behavior, not placeholder smoke tests.

### Environment and data

- Start the local PostgreSQL service with `docker compose up -d db`. The Compose service and credentials are local-only.
- Copy `example.env` to an ignored `.env` file. Never place real values in templates, documentation, source, or logs.
- Use `pnpm db:migrate` for intentional local schema development and `pnpm db:deploy` for committed migrations in hosted environments.
- Do not run destructive database commands without explicit approval. Keep database access inside `src/lib/prisma.ts`.
- `prisma.config.ts` owns CLI datasource configuration; `src/lib/prisma.ts` owns the runtime driver adapter and singleton.
- Keep `docker-compose.yaml` local-only. `docker-compose.coolify.yaml` and `Dockerfile` own production packaging; its one-shot `migrate` service must complete before `app` starts.

### Application boundaries

- Public routes live in `src/app/(landing)` and `src/app/(main)`.
- Server Actions live in `src/app/actions`. Authenticate every private write and validate form data at this boundary.
- `src/proxy.ts` applies Clerk middleware across application and API routes. Page- and action-level authorization remain explicit.
- The Clerk webhook must verify Svix headers before parsing or writing its payload. Contract changes require matching Clerk dashboard configuration and documentation.
- The `Post.content` field contains Markdown. Do not enable raw HTML without a documented sanitization policy.
- Keep canonical URL handling in `src/lib/app-url.ts`; do not reintroduce hardcoded production origins.

### Interface work

- Preserve the Tailwind tokens in `src/app/globals.css` and the shadcn/ui-compatible primitives in `src/components/ui`.
- Use the configured `@/` alias and the repository's import and formatting rules.
- Check landing, posts, article, create, profile, about, and contact routes after material interface changes. Check both signed-out and signed-in states where they differ.

### Documentation and verification

- Keep maintainer documentation under `docs/` and link important entry points from the root README.
- Keep living plans for major migrations and architectural changes in `docs/plans/`.
- Update documentation whenever commands, routes, environment variables, data workflows, hosting requirements, or visible behavior change.
- Before committing, inspect the diff for secrets, generated clients, unrelated changes, and stale instructions. Local commits are allowed; pushing and deployment require explicit authorization.
