# Architecture

## System summary

Drites is one Next.js Node application backed by PostgreSQL. There is no separate API service.

```mermaid
flowchart LR
  Browser[Browser] --> Next[Next.js App Router]
  Browser --> AuthRoute[Better Auth route]
  AuthRoute --> Auth[Better Auth module]
  Next --> Actions[Server Actions]
  Next --> Pages[Server Components]
  Auth --> DB[Prisma database module]
  Actions --> DB
  Pages --> DB
  DB --> Postgres[(PostgreSQL)]
```

Server Components perform reads. Server Actions validate, authenticate, authorize, and write. Client Components own forms and optimistic interaction state. Better Auth stores sessions and credential accounts in PostgreSQL. Protected pages and actions resolve the complete server session rather than trusting cookie presence.

## Source layout

| Path                        | Responsibility                                                           |
| --------------------------- | ------------------------------------------------------------------------ |
| `src/app/(landing)`         | Landing, about, and contact pages                                        |
| `src/app/(main)`            | Feed, article, create, and profile pages                                 |
| `src/app/(auth)`            | Email-and-password sign-in and sign-up pages                             |
| `src/app/actions`           | Post, interaction, comment, and feedback mutations                       |
| `src/app/api/auth/[...all]` | Better Auth HTTP handler                                                 |
| `src/components`            | Application components and shadcn/ui-compatible primitives               |
| `src/lib/auth.ts`           | Better Auth configuration and Prisma adapter                             |
| `src/lib/auth-session.ts`   | Current-user interface for Server Components and Server Actions          |
| `src/lib/auth-client.ts`    | Browser sign-in, sign-up, and sign-out client                            |
| `src/lib/prisma.ts`         | Prisma 7 generated client, PostgreSQL adapter, and development singleton |
| `src/lib/app-url.ts`        | Validated canonical origin and absolute URL construction                 |
| `prisma/schema.prisma`      | PostgreSQL domain and auth model                                         |
| `prisma/migrations`         | Ordered production schema history                                        |

## Routes

| Route                 | Access    | Behavior                                                      |
| --------------------- | --------- | ------------------------------------------------------------- |
| `/`                   | Public    | Product landing page                                          |
| `/about`              | Public    | Product background                                            |
| `/contact-us`         | Public    | Validates and stores a `Feedback` submission                  |
| `/posts`              | Public    | Lists posts newest first                                      |
| `/posts/[slug]`       | Public    | Renders Markdown; `[slug]` is currently the post cuid         |
| `/create`             | Signed in | Creates a post through a Server Action                        |
| `/profile/[username]` | Public    | Shows that user's posts, likes, and bookmarks                 |
| `/sign-in`            | Public    | Creates a database-backed Better Auth session                 |
| `/sign-up`            | Public    | Creates a user and credential account                         |
| `/api/auth/[...all]`  | Public    | Better Auth endpoint family with origin and rate-limit checks |
| `/robots.txt`         | Public    | Uses the canonical origin and blocks `/api/`                  |
| `/sitemap.xml`        | Public    | Dynamically reads current posts and username-bearing profiles |

Missing posts and profiles use the application not-found response. Only an authenticated post owner can delete a post; the owner-only control is also hidden from other profile visitors.

## Data model and invariants

| Model          | Purpose                           | Important invariants                                           |
| -------------- | --------------------------------- | -------------------------------------------------------------- |
| `User`         | Auth identity and public profile  | Email and username unique; legacy IDs remain stable            |
| `Session`      | Signed-in browser session         | Token unique; deleted with its user                            |
| `Account`      | Authentication method             | Credential identity unique by issuer and account ID            |
| `Verification` | Expiring verification token       | Indexed by identifier; currently unused without email delivery |
| `Post`         | Title, summary, and Markdown body | Belongs to one user                                            |
| `PostLike`     | A user's like on a post           | One row per `(userId, postId)`                                 |
| `Bookmark`     | A user's saved post               | One row per `(userId, postId)`                                 |
| `Comment`      | Text attached to a post           | Ordered by creation time when displayed                        |
| `Feedback`     | Public contact submission         | Independent of authentication                                  |

User and post deletion cascade through their owned relations. Interaction actions use compound unique keys and upserts, so retries cannot create duplicate likes or bookmarks.

## Boundary modules

### Database

Prisma 7 generates its client into ignored `src/generated/prisma`. `src/lib/prisma.ts` is the only construction site: it validates `DATABASE_URL`, creates the `PrismaPg` adapter, and reuses one client during development. `prisma.config.ts` separately supplies the datasource URL to migration and generation commands.

### Public origin

`src/lib/app-url.ts` validates `APP_URL`, removes a trailing slash, and constructs absolute URLs. Root metadata, article metadata, share links, `robots.txt`, and the dynamic sitemap all use this module. Local development may omit the variable; every non-development environment must set it.

### Authentication

`src/lib/auth.ts` is the Better Auth module. It owns the Prisma adapter, production origin, trusted origin, password limits, and username rules. `src/lib/auth-session.ts` gives application callers one current-user interface and repeats full session validation for protected writes. Better Auth hashes new passwords and stores the result in `Account`; it stores opaque session tokens in `Session`.

Five Clerk-era users remain in `User` so their posts and interactions keep the same foreign keys. They have no credential `Account` because Clerk had no password hash to migrate. Those users are intentionally locked. New unverified signups never inherit a legacy identity by matching its email.

## Main request flows

### Publishing

1. `/create` rejects a signed-out visitor.
2. The Server Action repeats authentication and validates bounded title, description, and Markdown content.
3. Prisma creates the post under the Better Auth user.
4. The action revalidates the feed and the client navigates to the new cuid route.

Raw Markdown is rendered through `react-markdown`; raw HTML is not enabled.

### Interactions

Like and bookmark clients update optimistically, then call authenticated Server Actions. Database uniqueness handles repeated requests. Comments validate their content, persist through Prisma, and revalidate the article route.

### Discovery

The feed and profile pages query PostgreSQL on demand. Article/profile lookup functions use React request caching so metadata and page rendering can share a read. The sitemap is dynamic: it does not freeze an empty database result into the build artifact.

## Deliberate constraints

- The application stays one deployable unit until a demonstrated scaling or ownership boundary warrants another service.
- PostgreSQL remains the source of post content; recovered articles are not duplicated into source-controlled MDX.
- No second UI or motion library is introduced. Tailwind tokens and the existing primitives remain the interface system.
- Public profile interaction tabs are current product behavior, not an authorization boundary.
