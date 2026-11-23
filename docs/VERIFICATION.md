# Verification record

Local checks used Node 25.8.2 on macOS, PostgreSQL through PGlite, and Chromium through Playwright.

| Check | Result |
| --- | --- |
| TypeScript, ESLint, formatting and production build | Passed |
| Vitest | 84 passed, including the real migrations in PostgreSQL with local Auth and Storage schema fixtures |
| Python migration tests | 9 passed, including source text round trips, idempotency and original image bytes |
| Unconfigured public browser suite | 19 passed, including navigation, animation, responsive layout, protected routes and axe scans |
| Reference screenshot comparison | Passed at 375, 640, 768, 1024 and 1440px with six original cover images |
| Populated article browser check | Passed for Work and Blog detail routes, category isolation, and uncached media delivery |
| Dependency audit | Zero known vulnerabilities at the time of checking |
| Authenticated studio browser suite | Skipped because no disposable Supabase project or admin credentials were supplied |

The reference run measured the navigation header, introduction, Work and Blog sections, contact section, and card and image bounds. The final measured geometry matched at all five widths. Screenshots capture the completed homepage and the handwriting stage. The screenshot test compares layout, content, colors, and typography metrics. It does not require pixel identity between frames captured at different animation times.

The splash hides the navigation while the animation is active, increases skip-hint contrast, and supports keyboard skipping and reduced motion. Navigation spacing tightens below 360px. Archive links are available from the Work and Blog headings. Article bylines use initials until an author portrait is available.

## Reproduce the reference check

Restore the private source bundle to `work/` and `content-migration/`. Start each server in a separate terminal:

```sh
node scripts/visual-fixtures.mjs
```

```sh
NEXT_DIST_DIR=.next-visual NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:4174 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=visual-fixture-key npm run dev -- --port 3002
```

Run `npm run test:visual` with Chromium installed. Screenshots and measurements are written under `test-results/visual-reference/`. The local fixture supplies the original homepage card data and images. Production content comes from Supabase.

## Release requirements

- The hosted Supabase project returns two published Work entries and two published Blog entries. All four are featured. The remaining two pieces are drafts.
- The local production server connected to hosted Supabase passed 19 browser checks. The test for an unconfigured Supabase environment was skipped. The public layout test compares the homepage and four standalone pages at 375, 768, 1024 and 1440px.
- The unit suite passed 90 checks, including screenplay table editing and serialization, PostgreSQL draft persistence and article rendering. The hosted authenticated studio browser journey remains to be run against a disposable project.
- Compare the imported layouts against the PDFs before converting them to structured blocks. Review cover rights and add approved covers through the media library.

Studio upload requests are capped at 4 MiB to fit Vercel's default function request limit. The separate importer supports originals up to the bucket's 10 MiB limit. [Vercel Functions limits](https://vercel.com/docs/functions/limitations)
