# Architecture

## System summary

Drites is one Next.js Node application backed by PostgreSQL. There is no separate API service.

```mermaid
flowchart LR
  Browser[Browser] --> Next[Next.js App Router]
  Next --> Clerk[Clerk]
  Clerk -->|signed user events| Webhook[POST /api/webhooks]
  Next --> Actions[Server Actions]
  Next --> Pages[Server Components]
  Webhook --> DB[Prisma database module]
  Actions --> DB
  Pages --> DB
  DB --> Postgres[(PostgreSQL)]
```

Server Components perform reads. Server Actions validate, authenticate, authorize, and write. Client Components own forms and optimistic interaction state. `src/proxy.ts` attaches Clerk request context but does not replace page- or action-level authorization.

## Source layout

| Path                   | Responsibility                                                           |
| ---------------------- | ------------------------------------------------------------------------ |
| `src/app/(landing)`    | Landing, about, and contact pages                                        |
| `src/app/(main)`       | Feed, article, create, and profile pages                                 |
| `src/app/actions`      | Post, interaction, comment, and feedback mutations                       |
| `src/app/api/webhooks` | Signed Clerk-to-database user synchronization                            |
| `src/components`       | Application components and shadcn/ui-compatible primitives               |
| `src/lib/prisma.ts`    | Prisma 7 generated client, PostgreSQL adapter, and development singleton |
| `src/lib/app-url.ts`   | Validated canonical origin and absolute URL construction                 |
| `src/proxy.ts`         | Clerk proxy matcher                                                      |
| `prisma/schema.prisma` | PostgreSQL domain model                                                  |
| `prisma/migrations`    | Ordered production schema history                                        |

## Routes

| Route                 | Access        | Behavior                                                      |
| --------------------- | ------------- | ------------------------------------------------------------- |
| `/`                   | Public        | Product landing page                                          |
| `/about`              | Public        | Product background                                            |
| `/contact-us`         | Public        | Validates and stores a `Feedback` submission                  |
| `/posts`              | Public        | Lists posts newest first                                      |
| `/posts/[slug]`       | Public        | Renders Markdown; `[slug]` is currently the post cuid         |
| `/create`             | Signed in     | Creates a post through a Server Action                        |
| `/profile/[username]` | Public        | Shows that user's posts, likes, and bookmarks                 |
| `/api/webhooks`       | Clerk webhook | Verifies Svix and syncs created, updated, or deleted users    |
| `/robots.txt`         | Public        | Uses the canonical origin and blocks `/api/`                  |
| `/sitemap.xml`        | Public        | Dynamically reads current posts and username-bearing profiles |

Missing posts and profiles use the application not-found response. Only an authenticated post owner can delete a post; the owner-only control is also hidden from other profile visitors.

## Data model and invariants

| Model      | Purpose                           | Important invariants                                      |
| ---------- | --------------------------------- | --------------------------------------------------------- |
| `User`     | Application copy of a Clerk user  | Clerk ID primary key; email and non-null usernames unique |
| `Post`     | Title, summary, and Markdown body | Belongs to one user                                       |
| `PostLike` | A user's like on a post           | One row per `(userId, postId)`                            |
| `Bookmark` | A user's saved post               | One row per `(userId, postId)`                            |
| `Comment`  | Text attached to a post           | Ordered by creation time when displayed                   |
| `Feedback` | Public contact submission         | Independent of authentication                             |

User and post deletion cascade through their owned relations. Interaction actions use compound unique keys and upserts, so retries cannot create duplicate likes or bookmarks.

## Boundary modules

### Database

Prisma 7 generates its client into ignored `src/generated/prisma`. `src/lib/prisma.ts` is the only construction site: it validates `DATABASE_URL`, creates the `PrismaPg` adapter, and reuses one client during development. `prisma.config.ts` separately supplies the datasource URL to migration and generation commands.

### Public origin

`src/lib/app-url.ts` validates `APP_URL`, removes a trailing slash, and constructs absolute URLs. Root metadata, article metadata, share links, `robots.txt`, and the dynamic sitemap all use this module. Local development may omit the variable; every non-development environment must set it.

### Identity mirror

The Clerk webhook verifies the raw body before interpreting it. Create and update events are idempotent upserts. Delete events remove the mirrored user and rely on database cascades. A valid Clerk session without a corresponding row cannot create relational application data, so production webhook delivery is part of the runtime contract.

## Main request flows

### Publishing

1. `/create` rejects a signed-out visitor.
2. The Server Action repeats authentication and validates bounded title, description, and Markdown content.
3. Prisma creates the post under the mirrored Clerk user.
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
