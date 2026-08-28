# Architecture

## System summary

Drites is one Next.js application backed by PostgreSQL. There is no separate API service.

```mermaid
flowchart LR
  Browser[Browser] --> Next[Next.js App Router]
  Next --> Clerk[Clerk authentication]
  Clerk -->|signed user webhook| Webhook[POST /api/webhooks]
  Next --> Actions[Server Actions]
  Next --> Pages[Server Components]
  Webhook --> Prisma[Prisma Client]
  Actions --> Prisma
  Pages --> Prisma
  Prisma --> Postgres[(PostgreSQL)]
```

The App Router renders public pages and signed-in experiences. Server Components perform reads through Prisma. Server Actions authenticate requests and write application data. Clerk manages sessions in middleware and components. A signed Clerk webhook mirrors identity data into PostgreSQL so posts and interactions can use relational foreign keys.

## Source layout

| Path                   | Responsibility                                                        |
| ---------------------- | --------------------------------------------------------------------- |
| `src/app/(landing)`    | Landing, about, and contact pages                                     |
| `src/app/(main)`       | Post feed, post detail, create, and profile pages                     |
| `src/app/actions`      | Server-side mutations for posts, interactions, comments, and feedback |
| `src/app/api/webhooks` | Clerk to Prisma user synchronization                                  |
| `src/components`       | Application and UI components                                         |
| `src/lib/prisma.ts`    | Shared Prisma client                                                  |
| `prisma/schema.prisma` | PostgreSQL data model                                                 |
| `src/middleware.ts`    | Clerk middleware matcher                                              |

## Routes

| Route                 | Access        | Behavior                                                       |
| --------------------- | ------------- | -------------------------------------------------------------- |
| `/`                   | Public        | Product landing page                                           |
| `/about`              | Public        | Product background                                             |
| `/contact-us`         | Public        | Writes contact submissions to `Feedback`                       |
| `/posts`              | Public        | Lists posts newest first                                       |
| `/posts/[slug]`       | Public        | Renders one Markdown post; `[slug]` is currently the post cuid |
| `/create`             | Signed in     | Creates a post through a Server Action                         |
| `/profile/[username]` | Public        | Shows that user's posts, likes, and bookmarks                  |
| `/api/webhooks`       | Clerk webhook | Verifies Svix headers, then creates or updates a user          |
| `/robots.txt`         | Public        | Allows site crawling and blocks `/api/`                        |
| `/sitemap.xml`        | Public        | Includes static pages, posts, and profiles                     |

`src/middleware.ts` runs Clerk middleware for application routes, but it does not make every route private. The create page redirects signed-out visitors, and each private Server Action checks the Clerk session again.

## Data model

| Model      | Purpose                           | Important relationships                           |
| ---------- | --------------------------------- | ------------------------------------------------- |
| `User`     | Application copy of a Clerk user  | Owns posts, likes, bookmarks, and comments        |
| `Post`     | Title, summary, and Markdown body | Belongs to a user; owns interactions and comments |
| `PostLike` | A user's like on a post           | References one user and one post                  |
| `Bookmark` | A user's saved post               | References one user and one post                  |
| `Comment`  | Text attached to a post           | References one user and one post                  |
| `Feedback` | Contact-form submission           | Independent of authentication                     |

Deleting a post cascades to its likes, bookmarks, and comments. User deletion is not implemented. Most user-owned relations declare cascades, but `PostLike.user` does not, so a direct user deletion may be rejected while that user has likes on other authors' posts.

`PostLike` and `Bookmark` do not yet have compound unique constraints on `userId` and `postId`. The UI intends one of each interaction per user and post, but the database does not enforce that rule.

## Main request flows

### Sign-up and user mirror

1. Clerk creates or updates an identity.
2. Clerk sends a signed event to `/api/webhooks`.
3. The route verifies the Svix headers and payload signature.
4. The route validates a normalized user object with Zod.
5. Prisma creates or updates the `User` row using the Clerk user ID.

If this webhook is missing or fails, the visitor may have a valid Clerk session but cannot create related database records.

### Publishing

1. `/create` checks for a Clerk user ID.
2. The client form calls the `createPost` Server Action.
3. The action repeats the authentication check, validates required fields, and creates the post.
4. The action revalidates `/posts`; the client redirects to the new post ID.

The database stores raw Markdown in `Post.content`. `react-markdown` renders it on the post page without enabling raw HTML.

### Interactions

Likes, bookmarks, and comments call Server Actions. Each action authenticates through Clerk and writes through Prisma. The client applies optimistic state for likes and bookmarks. Post details read comments separately. Their display order is undefined because the query has no explicit ordering.

### Discovery and metadata

The post feed queries PostgreSQL on the server. Post and profile pages derive metadata from their records. The sitemap queries posts and users during the production build, but catches database errors and still emits a static sitemap. If PostgreSQL is unavailable at build time, the build succeeds with only static routes in the sitemap. Robots and root metadata use hardcoded origins. Those origins currently disagree and must be unified before launch.

## Architecture constraints before launch

- Commit an initial Prisma migration and make migrations part of deployment.
- Choose one public origin and derive every canonical URL from one configuration value.
- Make sitemap generation either require build-time database access or run dynamically so database failures cannot silently publish an incomplete index.
- Make the Clerk user webhook idempotent and define deletion behavior.
- Enforce one like and one bookmark per user and post at the database level.
- Decide whether profile likes and bookmarks are public product behavior.
- Add validation and abuse controls at the public feedback and content-write boundaries.

The tracked launch work and verification order live in [deployment readiness](deployment-readiness.md).
