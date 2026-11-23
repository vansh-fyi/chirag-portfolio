# Implementation checklist

## Audit (2026-11-23)
- [x] Inventory entire repository: no application, package manifest or environment supplied.
- [x] Read existing README/AGENTS and three references in design/.
- [x] Locate six PDF manuscripts and six PNG assets in work/; retain originals.
- [x] Identify exact homepage: 896px outer width, 24px gutters, 672px introduction, square three-column cards at 768px, stone-300 canvas, Newsreader/Caveat.
- [x] Identify splash timing: 85ms letters, 320ms pause, 350ms pen entry, 2.4s writing, 600ms lift, 550ms pause, 700ms exit, 60ms content stagger.

## Ordered implementation
- [x] Architecture: official documentation, compatible dependency versions, typed data boundaries.
- [x] Design system: primitive/semantic Tailwind tokens; shared UI, layout, cards, article components.
- [x] Homepage: faithful source copy/layout/SVG and lifecycle-safe GSAP splash; visual verification.
- [x] Public archives/detail routes, search/filter/pagination, shared safe JSON renderer, metadata.
- [x] Supabase: migrations, role checks, cookie session refresh, private storage, optimistic concurrency.
- [x] CMS: protected CRUD, editor, autosave, actual-renderer preview, tags/media/settings.
- [x] Migration: parse PDFs faithfully, manifest, idempotent upload/import; uncertain content remains draft.
- [x] QA: unit/browser/integration-policy tests, typecheck/lint/build, responsive visual comparisons.
- [x] Delivery: architecture/design/CMS/migration/setup/deployment documentation and explicit verification limits.

## Decisions and constraints
- Existing uncommitted source/documentation is user input and must be preserved.
- Next.js App Router + Supabase is explicit: use repository implementation and Vercel deployment instructions rather than switching hosting/runtime to Sites Workers.
- Public content comes only from Supabase. Missing configuration shows an honest empty/setup state, never a fake database fallback.
- Draft media stays in a private bucket; public image access requires a published reference and controlled server delivery.
- All source imports start as drafts pending text/cover/category review. The KK assignment's prototype category conflicts with source provenance; manifest records this.
- No real Supabase credentials are supplied. Live auth/storage/RLS journeys require a configured project and must be reported unverified until executed.

Official references: https://nextjs.org/docs/app/getting-started/installation ; https://supabase.com/docs/guides/auth/server-side/creating-a-client ; https://tiptap.dev/docs/editor/extensions/menus ; https://tailwindcss.com/docs/theme .

## Execution note
Foundation components were created before page composition. Independent backend/migration work ran in parallel with homepage implementation; visual acceptance remains a release gate rather than blocking independent schema work. Browser preview host was unavailable; Playwright comparison uses isolated test-only data, never a public database fallback.

## Release gates

- [ ] Hosted Auth, Storage and publishing verification against a configured Supabase project.
- [ ] Author review and import of six prepared writing drafts.
- [ ] Production deployment and domain verification.
