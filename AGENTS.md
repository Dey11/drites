# Drites — AGENTS.md

Drites is a public publishing application for readers and writers. Next.js App Router owns the web and server layers, Clerk owns identity, and Prisma persists the application's user mirror, posts, and interactions in PostgreSQL.

## Non-Negotiable Core Principles

- Treat Clerk as the source of authentication truth. Treat the Prisma `User` row as the application profile and relation anchor.
- Keep authenticated writes on the server. Check identity and resource ownership before changing user-owned data.
- Manage production schema changes with committed Prisma migrations. Never use `prisma db push` against production.
- Keep secrets server-only. Only variables intentionally prefixed with `NEXT_PUBLIC_` may reach browser code.
- Use one canonical public origin for metadata, sitemap entries, robots output, and share links.
- Preserve the simple App Router architecture. Server Components read data, Server Actions perform application writes, and Client Components own browser interaction.

## Note

User instructions take precedence over this file. Keep changes inside the requested scope, protect active services and production data, and prefer clear modules over compatibility patches. This repository is still pre-deployment, so do not present a provisional setup as production-ready.

The root `AGENTS.md` is the canonical project instruction file. Do not create provider-specific copies with conflicting rules.

## Project Glossary

- **Drites user:** A Clerk identity mirrored into the Prisma `User` model by webhook.
- **Post:** A Markdown document stored in PostgreSQL. Routes currently call its cuid identifier a `slug`.
- **Interaction:** A like, bookmark, or comment attached to a post and user.
- **Feedback:** A public contact-form submission stored in PostgreSQL.
- **Public origin:** The final scheme and host used for canonical metadata and shared URLs.
- **Clerk webhook:** `POST /api/webhooks`, which currently handles `user.created` and `user.updated`.

## Development & Execution Rules

### Toolchain and commands

- Use pnpm because the repository owns `pnpm-lock.yaml`. Use pnpm 9 until the project pins a newer version and records its dependency build-script approvals.
- Use Node.js 20 LTS for local work and production builds until the project records a broader supported range.
- Install with `pnpm install`.
- Run the app with `pnpm dev`; run a production build with `pnpm build`; serve it with `pnpm start`.
- Run lint with `pnpm lint`, types with `pnpm exec tsc --noEmit`, and formatting checks with `pnpm exec prettier --check .`. Lint currently fails; do not hide that behind the build's lint bypass.
- No automated test runner is configured. Add focused tests when introducing behavior that warrants them, but do not add empty smoke coverage.

### Environment and data

- Start the local PostgreSQL service with `docker compose up -d db`. The Compose file is for local development only.
- Copy `example.env` to an ignored `.env` file. Do not place real credentials in templates or documentation.
- The current repository has no Prisma migrations. Use `pnpm exec prisma db push` only to bootstrap a disposable local database. Before hosting, create and commit an initial migration, then use `pnpm exec prisma migrate deploy` in production.
- Do not run destructive database commands without explicit approval. Supabase targets remain read-only unless the user explicitly authorizes a write.
- Keep Prisma access in server code. Reuse the client from `src/lib/prisma.ts`.

### Application boundaries

- Public routes live in `src/app/(landing)` and `src/app/(main)`.
- Server Actions live in `src/app/actions`. Validate untrusted form data and authenticate every private write at this boundary.
- Clerk middleware applies across application and API routes. Page-level access and action-level authorization remain explicit responsibilities.
- The Clerk webhook must verify Svix headers before writing user data. Changes to its event contract require matching Clerk dashboard configuration and documentation.
- The `Post.content` field contains Markdown. Do not add raw HTML rendering without a documented sanitization policy.

### Interface work

- Preserve the existing Tailwind tokens and shadcn/ui-compatible components in `src/components/ui`.
- Use the configured `@/` alias and the repository's import formatting rules.
- Check landing, posts, article, create, profile, about, and contact routes after material interface changes. Check signed-out and signed-in states where they differ.

### Documentation and verification

- Keep maintainer documentation under `docs/` and link important entry points from the root README.
- Put plans for major features, migrations, and architectural changes in `docs/plans/` when that work begins.
- Update documentation when environment variables, routes, database workflows, hosting requirements, or visible behavior change.
- Before committing, inspect the diff for secrets, unrelated changes, stale instructions, and generated files. Local commits are allowed; pushing and deployment require explicit user authorization.
