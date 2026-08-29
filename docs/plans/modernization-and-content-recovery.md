# Drites modernization and content recovery

## Goal

Move Drites onto the current stable Next.js, React, Tailwind CSS, Clerk, Prisma, linting, and support packages. Prepare it for a later Coolify deployment at `https://drites.sdey.me`, establish the new Neon database with committed migrations, and recover the surviving post data from the old Drites database.

## Starting context

The application used Next.js 15.2, a React 19 release candidate, Tailwind CSS 3, Clerk 6, and Prisma 6. It had no committed migration. The production URL was hardcoded inconsistently across metadata, robots, sitemap, and sharing code.

The authorized Vercel scope contained both `pf` and `drites` projects. The current PF database contained only its `Contact` table. The old Drites database was still reachable with the original Drites schema, one post, and related records. The authorized new Neon database was empty.

## Scope

- Upgrade runtime and development dependencies to current stable releases.
- Move to Next.js 16 conventions, including `proxy.ts` and ESLint CLI usage.
- Move Tailwind configuration from JavaScript to Tailwind 4 CSS configuration.
- Move Prisma to its generated client and PostgreSQL driver-adapter architecture.
- Add a committed initial migration for the empty Neon target.
- Centralize and validate the public origin with `https://drites.sdey.me` as the documented production value.
- Harden schema invariants required by likes, bookmarks, profiles, and user deletion.
- Make Clerk user synchronization idempotent and handle deletion.
- Copy recoverable records from the old Drites database into the new Neon database.
- Update setup, architecture, and deployment documentation.

## Non-goals

- Deploying or configuring Coolify.
- Changing DNS.
- Redesigning the interface.
- Importing PF's removed static MDX articles as Drites posts.
- Deleting or modifying the old Vercel databases.
- Replacing Clerk or PostgreSQL.

## Constraints

- Preserve existing routes and visible behavior unless a current framework contract requires a change.
- Keep the old Drites database read-only.
- Never commit or print database URLs, Clerk keys, Vercel tokens, or environment files.
- Use stable package releases. Prisma 8 is excluded while its registry release is an RC.
- Keep pnpm as the package manager and record its dependency build-script policy.
- Target Node.js 22.13 or newer, with Node.js 24 preferred for hosting.

## Chosen architecture

Prisma becomes the database module with one small application interface exported from `src/lib/prisma.ts`. Its PostgreSQL adapter, generated client, environment validation, and development singleton stay inside that module for locality.

Public URL construction becomes one configuration module. Metadata, sitemap, robots, and share links consume the same validated origin instead of repeating literals.

Tailwind uses its CSS-first configuration. Existing brand tokens remain intact, and no second UI or motion library is introduced.

The initial database migration includes the existing domain plus required uniqueness and cascade rules. Recovery copies users before posts and interactions, deduplicates interaction pairs, and verifies counts after import.

## Alternatives considered

- Keep Prisma 6. Rejected because this pass explicitly modernizes the full repository and Prisma 7 is stable.
- Use Prisma 8 RC. Rejected because release candidates do not belong in the first hosted version of a personal publishing database.
- Keep Tailwind 3 compatibility mode. Rejected because the existing CSS is small and Tailwind 4 has a direct migration path.
- Store recovered posts as source-controlled Markdown. Rejected for now because Drites already owns a database publishing model and the user asked to recover the original data.
- Import PF's historical MDX articles. Rejected because they were portfolio content, not rows from the Drites database.

## Implementation phases

1. Upgrade and pin the toolchain and dependencies.
2. Migrate Next.js, Clerk, ESLint, Tailwind, Prisma, and environment configuration.
3. Fix upgrade-exposed type, lint, and runtime failures without changing the product shape.
4. Create and apply the initial migration to the empty Neon database.
5. Copy and verify the old Drites rows.
6. Run the complete quality and production build checks.
7. Update the living documentation and readiness checklist.

## Validation

- Frozen dependency installation succeeds with the pinned package manager.
- Prisma Client generation and migration deployment succeed.
- ESLint, TypeScript, Prettier, and the Next.js production build pass.
- The production build uses the canonical origin and does not silently freeze an empty sitemap.
- The new database has the expected tables, migration record, users, post, and interaction counts.
- The recovered post title, content length, author relation, and timestamps match the source.
- The old Vercel databases remain unchanged.

## Risks

- Major releases may expose behavior changes in Clerk middleware, Server Actions, Tailwind preflight, or Prisma connection pooling.
- The provided Neon URL uses a pooled endpoint. Migration execution must be tested before relying on it for hosting.
- The recovered post author ID belongs to the old Clerk application. A different future Clerk application would require an explicit author reconciliation policy.
- The database copy must handle duplicate likes or bookmarks before new uniqueness constraints apply.

## Current status

Complete as of 2026-08-29. The stable compatible dependency set is installed; framework, database, URL, webhook, validation, and lint migrations are complete; the initial migration is committed and applied; and the historical Drites records were copied and independently verified. The old Vercel databases were not modified. No Coolify application, DNS record, or deployment was changed.

Recovered destination counts: 5 users, 1 post, 2 likes, 1 bookmark, 2 comments, and 0 feedback submissions. The recovered article is “What is useOptimistic hook and how to use it.”
