# Clerk to Better Auth migration

## Goal

Replace Clerk with self-hosted Better Auth email-and-password authentication, preserve all recovered content and legacy identities, and deploy the migration to the existing Drites Coolify application.

## Context

The deployed application still embeds a Clerk publishable key tied to the dead `drites.site` custom domain. Server-rendered HTML reaches Coolify, but Clerk fails during hydration and the browser replaces the page with a Next.js error screen. The Neon database contains five Clerk-backed users and one recovered post. None of those users has a Clerk password hash that can be migrated.

## Scope

- Add Better Auth with the Prisma adapter and PostgreSQL-backed sessions.
- Enable public email-and-password signup and sign-in.
- Keep usernames as Drites profile identifiers.
- Replace Clerk middleware, providers, webhooks, UI, and server authorization calls.
- Add and deploy a committed Prisma migration.
- Replace Clerk environment variables with a server-only Better Auth secret.
- Update Docker, Coolify, maintainer documentation, and release checks.
- Deploy and verify the existing `main` application at `https://drites.sdey.me`.

## Non-goals

- Email verification or password-reset email delivery before a mail provider is configured.
- Social sign-in, organizations, roles, or an administration dashboard.
- Automatically granting a new unverified signup ownership of a legacy Clerk identity.
- Transferring the recovered post to a new account before its intended owner explicitly identifies that account.
- Redesigning unrelated pages.

## Constraints

- Preserve all five legacy user IDs and every post, like, bookmark, and comment relation.
- Treat legacy users without credential accounts as locked. A matching email must not create or claim a second account.
- Keep authenticated authorization in server pages and Server Actions. Cookie presence alone never authorizes a write.
- Use one server auth module as the seam between Better Auth and application callers.
- Keep the production secret out of source, image layers, build arguments, logs, and Git.
- Run schema changes only through the committed Prisma migration and Coolify's existing one-shot migration service.

## Chosen architecture

`src/lib/auth.ts` owns Better Auth configuration and its Prisma adapter. `src/lib/auth-session.ts` exposes the small application-facing session interface used by Server Components and Server Actions. The Better Auth handler lives at `/api/auth/[...all]`, while a client module owns sign-in, sign-up, sign-out, and session refresh calls.

The existing `User` table becomes Better Auth's user table. The migration adds Better Auth's required user fields and creates `Session`, `Account`, and `Verification` tables. Existing Clerk IDs remain primary keys, so all content relations stay valid. Legacy rows receive no credential `Account`, which intentionally leaves them unable to sign in. New signups create both user and credential-account rows.

The interface uses dedicated `/sign-in` and `/sign-up` pages. The header reads the session on the server and renders ordinary links or a small sign-out control. Auth forms remain visually consistent with the existing Drites inputs and buttons. They use only short press feedback already appropriate for form controls; page-load and field animations remain absent.

## Alternatives considered

- Repair Clerk's old custom domain. Rejected because the user explicitly requested Clerk removal.
- Create a new user table and profile layer. Rejected because Better Auth can safely adopt the existing string IDs, and a second identity model would add migration complexity without current product value.
- Let matching emails claim legacy accounts. Rejected because signup email is unverified and would permit account takeover.
- Delete or rewrite legacy users. Rejected because foreign-key relations and identity history must remain intact.
- Add email delivery now. Rejected for this release because no authorized SMTP or transactional-email credential is available and the user selected an unverified launch.

## Implementation phases

1. Add Better Auth packages, configuration, schema, and migration.
2. Replace auth reads and writes throughout pages, actions, and the header.
3. Add sign-in and sign-up pages and remove the Clerk webhook and provider.
4. Update Docker, Compose, environment templates, project instructions, and runbooks.
5. Run static checks, build, migration inspection, and a local production-container pass.
6. Commit and push `main`, update only the Drites Coolify environment, deploy, and exercise the live auth flow.

## Validation

- Prisma validates and generates from the migrated schema.
- Lint, typecheck, formatting, and production build pass.
- Migration SQL preserves the five user IDs and all relation counts.
- A local production container serves public pages without external Clerk requests.
- Live signup creates one user, one credential account, and one session.
- Live sign-in, sign-out, protected create-page redirect, and authenticated create-page access work.
- Public routes, the recovered post, sitemap, and robots remain available.
- The deployed page contains no Clerk scripts, domains, packages, or environment references.

## Risks

- Existing users cannot sign in until an email provider enables password recovery or an explicit ownership transfer occurs.
- Public unverified signup permits addresses a registrant does not own. The UI and documentation must state this limitation, and email verification should be the next auth hardening step.
- Better Auth schema changes share the existing `User` table. The migration must normalize nullable legacy names before adding the non-null constraint.
- The auth secret change invalidates all sessions when rotated. Store one generated production value in Coolify and retain it across ordinary deployments.

## Current status

Complete. Commit `6be8af0c2d3be83ac89ff9b4348b8940f885ee98` was deployed to the existing Drites Coolify application on 2026-08-29. The migration finished, the app returned healthy, every checked public route and the recovered article returned 200, signed-out `/create` redirected to `/sign-in`, and a disposable production account completed signup, sign-out, sign-in, and authenticated `/create` access before being removed. The database retained five legacy users and one recovered post, with no disposable account, session, or credential rows left behind.

Public signup intentionally launches without email verification or password-reset delivery. The five legacy Clerk users remain locked until an explicit ownership transfer or a future verified recovery flow is implemented.
