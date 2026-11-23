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

- Apply both migrations in the intended Supabase project and provision Chirag's administrator account.
- Check hosted row policies and storage access for anonymous visitors, ordinary signed-in users and the administrator. Run the dedicated studio browser suite against a disposable project first.
- Review the six prepared drafts against their PDFs, including layout, cover choices, rights and category. Import and publish approved entries separately. Until then, the public archives display an empty state.
- Deploy with the configured production URL and check publishing and media access on the deployed host.

Studio upload requests are capped at 4 MiB to fit Vercel's default function request limit. The separate importer supports originals up to the bucket's 10 MiB limit. [Vercel Functions limits](https://vercel.com/docs/functions/limitations)
