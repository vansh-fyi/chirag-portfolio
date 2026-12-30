# AGENTS.md: Chirag Mohan Portfolio and Publishing Studio

## Mission
Build and maintain Chirag Mohan's creative-writing portfolio and first-party CMS using Next.js, TypeScript, Tailwind CSS and Supabase. The public website presents **Work** (professional/commissioned writing) separately from **Blog** (personal writing). Chirag must be able to publish and manage both without editing code.

This file is a standing set of instructions for coding agents. Read it **before** making changes. If a separate master project specification exists, follow it alongside this file. The actual HTML sources override any agent's visual preferences.

## Before making changes
1. Inspect the repository, package manifests, existing routes, assets, configuration and documentation. Do not assume an empty project.
2. Read **all** of `index.html`, `editor.html` and `preview.html` wherever they are located. Locate `work/` and `design/` if present. Identify the real content formats before designing import scripts.
3. Summarize the current state, proposed changes, dependency choices and a short implementation checklist. Then implement; do not spend time seeking approval for routine decisions.
4. Check current official documentation and package compatibility before installing libraries. Prefer maintained, accessible open-source tools with no required paid tier for core features.
5. Never invent or silently rewrite Chirag's writing or create fake production credentials. Report unavailable assets and external services clearly.

## Non-negotiable visual rules
- **`index.html` is the authoritative homepage reference. Reproduce it as closely as possible. Do not redesign it.** Preserve copy, hierarchy, section structure, stone palette, Newsreader/Caveat typography, dimensions, spacing, image ratios, links, hover behavior and responsive layout.
- **Preserve the complete startup animation:** typewriter spelling “Chirag Mohan”; blinking cursor; “Creative Writer” handwriting revealed by an SVG mask; the fountain-pen SVG tracking the writing; pen lift, splash exit and staggered homepage entrance. Preserve source timing and behavior. Use the maintained **GSAP** package, not a CDN. Provide skip and reduced-motion support without changing the standard animation.
- `editor.html` guides the CMS writing experience. `preview.html` guides the public reading experience. Improve their usability/accessibility where appropriate without replacing the literary editorial identity.
- Prioritize fidelity at specified desktop and mobile viewport sizes. Compare screenshots and document intentional differences.

## Styling and design system
- **Tailwind CSS only** for application styling. No CSS Modules, Sass/SCSS, styled-components, Emotion, page-level stylesheets or conventional hand-authored CSS rules. A minimal Tailwind import/theme entry is allowed. GSAP-controlled animation properties and required SVG attributes are allowed.
- Define **primitive tokens** (color, typography, spacing, radii, shadows, motion, breakpoints) and **semantic tokens** (surface, text, border, action, focus, status) centrally using Tailwind-supported theme mechanisms. Extract values from the supplied references; do not scatter raw hex values and arbitrary measurements across pages.
- **Pages compose reusable design-system components.** Do not directly implement duplicate visual components inside routes. Introduce a shared component or documented variant for reusable UI, including typography, containers, navigation, buttons, cards, article elements, dialogs, forms, editor controls and image treatments.
- Keep route files focused on routing, data loading and composition. Avoid excessive abstraction for genuinely one-off content.
- Use Newsreader, Caveat and JetBrains Mono in the roles established by the reference files; load via the supported Next.js font mechanism where practical.
- Accessible primitives from Radix UI or equivalent are preferable to hand-written dialog, dropdown, popover, keyboard or focus management.

## Technology decisions
- Next.js App Router, React and TypeScript (`strict` mode).
- Tailwind CSS with shared tokens, component variants and a standard class-merging utility.
- Supabase PostgreSQL, Auth and Storage, using official clients and current supported server-side patterns.
- Tiptap/ProseMirror for the CMS editor; use established extensions for formatting, media, tables if needed, drag handles and other editing features. Do **not** build a rich-text engine around raw `contenteditable` or `document.execCommand`.
- GSAP for the supplied animation; Lucide React for icons; Zod for boundary validation; established libraries for forms, notifications and tests when useful.
- Choose dependencies deliberately. Do not install parallel libraries for the same purpose, or recreate solved functionality without documenting why.

## Information architecture and data
Public routes: `/`, `/work`, `/work/[slug]`, `/blog`, `/blog/[slug]`, plus `/about` and `/contact` if appropriate to the supplied content. Preserve the homepage's section anchors. Protected CMS routes should cover login, overview, entry list/create/edit, media library, tags and settings.

Use a common posts model with a **required category of `work` or `blog`**; support status (`draft`, `published`, `archived`), slug, title, dek, excerpt, structured body, cover/media, tags, dates, SEO metadata, featured flag and ordering. Store structured rich-text documents in validated JSONB. Model profiles, tags, join records, media and site settings as needed, with migrations and proper constraints. Do not make separate, duplicative editing engines for Work and Blog.

Public pages must read published material from Supabase, not from hardcoded story dictionaries. The homepage's featured selections and ordering must be CMS-controlled while preserving its reference layout.

## CMS requirements
- Only authorized administrators can create, edit, delete, upload, publish, unpublish or configure the site. Use server-side authorization **and tested Supabase Row Level Security**; client-side checks alone are not security.
- Preserve the editor's document-first writing UI: title/dek, cover and caption, tags, Work/Blog selector, formatting toolbar, selection bubble, block insertion/reordering, word count, reading time, Save, preview and status feedback.
- Support paragraphs, headings, lists, links, bold/italic/underline, blockquote, images/captions, dividers, callouts, **structured script cues**, footnotes and endnotes. Implement custom Tiptap nodes only where maintained extensions are unsuitable.
- Autosave to Supabase with debouncing, save-state feedback, conflict protection and a recovery path. Browser local storage may assist recovery but **must not be the system of record**.
- Preview unpublished changes securely using the **same article renderer** as the public site. Never publish drafts just to preview them or leak them to public fetches.
- Supabase Storage must support uploading, choosing, reusing and safely deleting media. Validate uploads, store alt text/captions, and prevent accidental removal of images referenced by published writing.
- Content mutations must have clear errors, confirmations for destructive actions and cache invalidation so published updates appear without redeploying.

## Content migration
- Audit the original `work/` folders and attached assets before mapping content. Do not infer a whole article from homepage teaser copy or treat every folder image as a cover.
- Prepare a source-to-post import manifest with source paths, category suggestions, tags, associated images, missing information and import outcome.
- Preserve every author's words and meaningful formatting. Use maintained document parsers where appropriate. Mark unreadable or ambiguous files for review instead of fabricating missing text.
- Make imports repeatable/idempotent; retain original source files. Avoid duplicate posts and media on reruns.

## Security and correctness
- Never place Supabase service-role keys, secrets or privileged database clients in browser bundles. Commit `.env.example` with placeholders only.
- Enforce authentication and role-based authorization for **every** admin action, including Server Actions and route handlers. Make anonymous read access published-only. Test RLS for anonymous, ordinary logged-in and admin roles.
- Validate all mutations and upload types/sizes server-side. Render rich text through an allowlisted serializer/components; do not trust pasted HTML or render unsafe user-provided markup.
- Keep public pages server-rendered where appropriate and editor bundles restricted to admin routes. Use Next.js image and metadata facilities where practical.
- Provide accessible navigation, focus states, contrast, keyboard functionality, reduced motion and resilient mobile editor controls.

## Workflow and verification
Work in this order unless an existing repository requires a documented variation:
1. Audit sources and inventory writing/assets.
2. Verify dependencies and plan architecture/database.
3. Build primitive/semantic tokens and reusable UI components.
4. Recreate and **visually verify the homepage and entire splash animation**.
5. Implement archive and article components/routes.
6. Add Supabase schema, RLS, Auth and Storage.
7. Implement the CMS and shared preview renderer.
8. Import real writing and media with an audit log.
9. Run tests, address failures, document setup and deployment.

After each significant change run relevant type checking, linting, tests and build checks. Add automated coverage for slugging, reading time, content serialization, authorization, drafts, publication and media handling. Test complete journeys with Playwright, including homepage splash/skip, public Work/Blog separation, login restrictions, write/autosave/refresh, image upload, preview and publish/unpublish. Compare homepage screenshots at mobile, tablet and desktop resolutions.

Do not claim a live integration or successful deployment unless it was actually tested. If credentials or infrastructure are missing, finish code and document exact remaining external steps.

For studio changes run `npm run test:studio`. It uses a disposable local backend; never point tests at the hosted project. Edits to published posts must go through `post_drafts`, not `posts`.

## Documentation and delivery
Maintain `README.md` (setup, environment, migrations, deployment), `ARCHITECTURE.md`, `DESIGN_SYSTEM.md`, `CMS_GUIDE.md` and `CONTENT_MIGRATION.md` as relevant. Update this `AGENTS.md` when architecture changes affect agent behavior. Document decisions briefly, avoid stale instructions and never store credentials.

## Definition of done
The homepage and fountain-pen introduction match the source closely; all public routes render real published content; the design system is consistently used; no prohibited styling approach is introduced; Chirag can securely sign in, write, autosave, upload images, preview, manage tags and publish Work/Blog independently; Supabase data and RLS are validated; migration is accurate or outstanding items are explicitly logged; responsive/accessibility checks, type checks, tests and production build pass; and the project has reproducible setup documentation.

**Default operating rule: inspect first, reuse proven tools, preserve the homepage, compose from the design system, verify actual behavior, and clearly report anything unverified.**
