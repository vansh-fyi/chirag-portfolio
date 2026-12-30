# Architecture

Implementation checkpoint: 23 November 2026. Public and required studio routes are implemented. [docs/VERIFICATION.md](docs/VERIFICATION.md) is the release-owner record of executed checks. Hosted Supabase integration and deployment remain pending.

## Application boundaries

| Location                                           | Responsibility                                                                             |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `app/layout.tsx`                                   | Newsreader/Caveat/JetBrains Mono via Next fonts, metadata, skip link, toast host           |
| `app/page.tsx`                                     | Dynamic homepage composition; parallel featured Work/Blog queries                          |
| `components/layout/`                               | Shared public navigation and contact CTA                                                   |
| `components/portfolio/`                            | Introduction, featured cards and GSAP splash                                               |
| `components/ui/primitives.tsx`                     | Tailwind component variants, controls, containers, headings and states                     |
| `components/ui/overlays.tsx`                       | Radix dialogs, dropdowns, tooltips, popovers and checkbox                                  |
| `components/editor/`                               | Studio shell, login, writing list, media library and Tiptap rich editor                    |
| `components/content/{body,article,detail}.tsx`     | Allowlisted article blocks, article composition, detail queries/metadata and related posts |
| `components/portfolio/archive.tsx`                 | Search/tag archive and pagination controls                                                 |
| `lib/editor/extensions.tsx`                        | Script cue, callout, inline note and media-library image nodes                             |
| `lib/content/queries.ts`                           | Server-only published queries and admin reads                                              |
| `lib/content/types.ts`, `lib/supabase/database.ts` | Content and database types                                                                 |
| `lib/validation/content.ts`                        | Zod post, node, mark, slug, metadata and tag boundaries                                    |
| `lib/content/metrics.ts`                           | Plain text, word count and 200-words/minute estimate                                       |
| `lib/editor/use-autosave.ts`                       | One-second debounce, save serialization, version conflicts and browser recovery            |
| `app/admin/actions.ts`                             | Auth, validated post/tag/settings/media mutations and path revalidation                    |
| `lib/auth/admin.ts`                                | Verified Auth user plus database `is_admin()` check                                        |
| `lib/supabase/{config,client,server}.ts`           | Shared public-key configuration, browser client and cookie-aware server client             |
| `proxy.ts`                                         | Refresh Supabase session cookies; does not replace action/page authorization               |
| `app/auth/callback/route.ts`                       | Code exchange and redirect to studio or login                                              |
| `app/api/media/[id]/route.ts`                      | Controlled media delivery from private storage                                             |
| `scripts/`                                         | TypeScript CLI wrappers and Python extraction/import utilities                             |

Public route files now cover `/`, `/work`, `/work/[slug]`, `/blog`, `/blog/[slug]`, `/about` and `/contact`. Admin login, overview, posts list and media routes also exist, alongside auth callback and media endpoint. New/edit post links target `/admin/content/new` and `/admin/content/[id]/edit`; the new/edit routes now compose `PostEditor`, and tags/settings routes compose their management controls. `/admin/content/[id]/preview` reads saved content through the admin query and renders `Article`. The studio overview, content list/create/edit, media, tags, settings and saved-preview routes are implemented; their hosted end-to-end journeys remain unverified. Sitemap, robots, Open Graph image, icon and error/not-found modules have also been added.

## Data and publication

One `posts` table holds both required categories (`work`, `blog`) and statuses (`draft`, `published`, `archived`). Slugs are unique per category. Each row includes subtype/format, title, dek, excerpt, JSONB body, cover reference/caption, publication timestamp, SEO fields, featured selection and sort order. `getPublishedPosts` applies category, featured, title search, tag joins and subtype filters before pagination; it orders by sort order, newest publication and ID for stable ties, with a maximum fetched range of 100. The archive requests 13 rows for 12 cards plus next-page detection. Public/admin selections join cover alt text, caption and dimensions through `posts_cover_media_id_fkey`.

Missing Supabase configuration yields an empty published list or null detail. Configured query errors throw; they do not produce fake content. Homepage cards are sourced from featured published rows, limited to three per category. The design prototypes remain references, not a production content dictionary.

`save_post` is a security-invoker transaction. It checks admin role, locks an existing row, compares `expected_updated_at`, validates tag IDs, updates the post and replaces tag associations together. Publishing is immediate, including when a future byline date is supplied; no scheduler is implemented. Publication fills a missing date; the editor exposes local date/time input and stores an ISO timestamp. Subtype is saved by the same RPC. The autosave merge retains the canonical server publication date without overwriting a newer local date edit. The `posts_touch` trigger updates the version timestamp; `posts_revision` records the old row. Two tabs saving the same version should result in a conflict rather than a silent overwrite; this still needs live verification.

The present schema edits a single post body. It does not provide a separate working draft of an already-published post: saving such a row can change public content immediately. Preview displays the buffer or saved post; it is not separate draft revision storage.

## Database and access control

The ordered migrations are `202611230001_backend.sql` (schema, RPCs, constraints, RLS and bucket) and `202611230002_media_metadata.sql` (media dimensions and uploader reference). They are under `supabase/migrations/`. The schema includes:

| Table       | Access intent in migration                                                 |
| ----------- | -------------------------------------------------------------------------- |
| `profiles`  | Own profile/admin read; no API self-promotion writes                       |
| `posts`     | Anonymous published-only read; admin CRUD                                  |
| `tags`      | Public taxonomy read; admin CRUD                                           |
| `post_tags` | Associations readable through visible posts; admin CRUD                    |
| `media`     | Admin read/write; public read when referenced by published content         |
| `settings`  | Public JSON settings read; admin writes, IDs `site`, `contact`, `homepage` |
| `revisions` | Admin read; populated by trigger, deleted with parent post                 |

Settings are public: never put credentials or private notes in them. The actual table name is `settings`, not the earlier proposed `site_settings`. `lib/content/site-settings.ts` reads the public title and description for root metadata. The contact form uses server-only environment variables for routing and delivery.

`requireAdmin()` verifies `auth.getUser()` then calls `is_admin()`. Studio layout guards and mutations use server checks; RLS is the independent database boundary. Sign-in rejects non-admin users and signs them out. No public signup UI is established. Admin onboarding requires an owner-provisioned Auth account and `profiles.role='admin'`, documented in README.

`tests/backend-policies.test.ts` executes both actual migrations in PostgreSQL/WASM (PGlite), with a bootstrap for Supabase-owned schemas and roles. It covers anonymous/reader/admin visibility, writes, transactional saves, conflicts and media access revocation. These local policy tests are distinct from hosted Supabase verification. Anonymous, reader and admin direct-API tests, including storage and RPCs, must run against a configured Supabase environment. Service-role credentials bypass RLS and belong only in the controlled importer, never browser or normal runtime clients.

## Media

`writing-media` is private with a 10 MiB object limit and PNG/JPEG/GIF/WebP allowlist. `lib/validation/media.ts` uses Sharp to identify the actual format and decode pixels, checks the declared MIME, enforces a 40-million-pixel limit and 20,000px maximum per side, and rejects multi-frame files. Studio uploads are capped at 4 MiB to fit the default Vercel request limit. The importer can use the full bucket limit. Uploads store width, height and the authenticated uploader UUID. This is image validation, not a malware scan.

Bodies reference images by `mediaId`, covers by `cover_media_id`. `media_is_public` checks currently published covers and nested body references. The media route validates UUID, checks visibility/admin status, downloads with the request's client and returns private/no-store responses with nosniff and a sandbox policy. `MediaImage` in `components/ui/media-image.tsx` deliberately bypasses the Next optimizer so publication checks run for each request. Article covers use joined alt text and dimensions, falling back to legacy dimensions when metadata is absent. There are no permanent public bucket URLs.

A database trigger blocks metadata deletion while **any post**, including drafts, references the image. This is stricter than the UI's published-only wording. Deletion removes metadata before the object; object cleanup failure is surfaced for operator repair. Upload rollback can also require orphan review. Storage and database operations are not a single transaction.

## Rich text and autosave

Tiptap TableKit provides editable Script / Screenplay tables. Validation checks the table, row, and cell structure, and the shared article renderer emits semantic HTML tables. The tables use the existing `posts.body` JSONB column.

Before recursive Zod parsing, an iterative raw-value pass rejects depth over 40, more than 100,000 visited values, containers over 10,000 entries and over two million string characters. Zod then allowlists content nodes/marks and safe links, validates media UUIDs, limits node text/children, and enforces typed child structure: document/container block children, paragraph/heading inline children, required text on text nodes, heading levels 1–6 and list/list-item relationships. Inline notes require unique IDs and a valid footnote/endnote kind; the editor transaction plugin replaces blank or duplicated note IDs. These are application validation boundaries, not full database validation of every JSON node. `components/content/body.tsx` renders allowlisted nodes as React components and drops unknown node types. Links are scheme-checked; body images use media IDs. `lib/editor/extensions.tsx` defines script cues, callouts, notes and library images; `rich-editor.tsx` provides toolbar, bubble menu, block controls and drag handle with `immediatelyRender: false`. Focused schema tests roundtrip script cues, callouts, inline notes and library images through Tiptap JSON/HTML and the validation boundary. The canonical editor note type is `note`; the public reader also handles legacy `footnote`/`endnote` aliases. Unsupported `footnoteReference`, `endnotes` and `footnotes` wrappers are excluded from validation. Article JSON-LD is generated from data with `<` escaped. Never render arbitrary stored HTML.

`use-autosave.ts` tracks unsaved generations, serializes in-flight saves and debounces for one second. New pieces are saved once they have any content; a missing title or slug is filled in. Explicit Save drains queued generations before returning success; stale responses preserve newer edits. Conflicts block further saves until resolved. On first save, the new-document recovery key migrates from `chirag-recovery:new` to the returned UUID and the URL becomes `/admin/content/[id]/edit`; subsequent failures are recoverable after refresh. JSON download preserves the current buffer. A successful server save clears recovery when possible. Local storage is not the system of record.

Edits to a published post are written to `post_drafts` through `save_post_draft`, never to `posts`, because visitors can read every column of a published row. The version token is the pending edit's `updated_at` when there is one, otherwise the post's; `save_post` checks it, publishes and deletes the pending edit in one transaction. `getAdminPost` lays the pending edit over the live row. Previews stay admin-only and use the public article renderer.

`saveInput` copies the document through JSON before calling a Server Action. ProseMirror attribute objects have no prototype and React refuses to send them, so without the copy any heading, link, image or table fails to save. Cache revalidation runs in `after()`, since revalidating inside the action would reload the open editor. `/admin/homepage` uses `arrange_homepage`, which assigns negative `sort_order` values so chosen pieces precede the default 0. Homepage and About text lives in the `homepage` setting, with the approved copy in `lib/content/homepage.ts` as fallback. `scripts/local-backend.mjs` is a test-only stand-in for Supabase.

## Runtime and operations

Next.js server rendering, Server Actions, cookie auth and private media require a server-capable deployment. `next.config.ts` sets a 12 MB Server Action body limit and several security headers. The root layout uses `NEXT_PUBLIC_SITE_URL` for metadata. Content changes target public paths (`/`, archives, detail patterns, contact/about, sitemap and robots), not the admin/root layout. Published saves and transitions away from published invalidate public content; private draft autosaves and uploads do not trigger a CMS refresh. Explicit auth changes revalidate the admin layout; list/media/tag UI can refresh after its own actions. Actual hosted publish/unpublish visibility still needs a browser/live test.

Use npm, the lockfile and Node 24 from `.nvmrc` (`engines.node >=22.13.0`). `.env.example` provides the application/import variable contract. Both migrations and the local Supabase CLI configuration are included. Read README for onboarding, local/Vercel setup and backups. ESLint 9.39.5 remains for Next plugin compatibility. The implementation team reports passing tests, typecheck, lint and build; dated outcomes belong in [docs/VERIFICATION.md](docs/VERIFICATION.md).

## Remaining release evidence

Complete visual/reference and public-browser acceptance, author review of extraction/cover/category choices, hosted Supabase role/API/auth/media/publishing journeys, and backup restoration. No hosted Supabase integration or deployment has been verified. Local mocked/editor and PostgreSQL/WASM tests do not replace those checks.
