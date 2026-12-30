# Chirag Mohan

**Creative writing portfolio and publishing studio**

A literary, editorial-style portfolio for Chirag Mohan, bringing professional writing (**Work**) and personal writing (**Blog**) into one website with a private, self-managed CMS. The aim remains a calm, typographic portfolio and a writing studio Chirag can use without editing code.

The [live portfolio](https://chiragmohan.vercel.app/) runs on Vercel and reads published writing from hosted Supabase. See [docs/VERIFICATION.md](docs/VERIFICATION.md) for the verification record.

## Sources and implementation

Read [AGENTS.md](AGENTS.md) before changing code. [design/index.html](design/index.html) is the authoritative homepage, including its typewriter and fountain-pen introduction. [design/editor.html](design/editor.html) guides the writing studio; [design/preview.html](design/preview.html) guides article presentation. Preserve Chirag's words in `work/`; prototype teasers are not complete manuscripts.

The application uses Next.js 16 App Router, React 19, strict TypeScript, Tailwind 4, Supabase Auth/PostgreSQL/Storage, Tiptap 3, GSAP 3, Radix, Zod and Lucide. npm and `package-lock.json` define the dependency installation. See [dependency research](docs/DEPENDENCIES.md) for versions, official references and licenses.

The public site has separate Work and Blog archives and article pages, plus About and Contact. The homepage keeps the `#work`, `#blog`, `#about` and `#contact` section anchors. The private studio is at `/admin` and includes content, media, tags and settings. Editors can save drafts, preview unsaved changes and publish from the studio.

## How publishing works

Supabase Auth handles sign-in. The studio checks the user's admin role before saving. PostgreSQL stores Work and Blog in the same `posts` table and uses `category` to keep their archives separate. The editor saves structured Tiptap JSON in `posts.body`. Preview and public articles use the same renderer. Post status controls public visibility. Supabase Storage holds images in the private `writing-media` bucket. The site serves images referenced by published posts.

Use **Add → Script cue** for dialogue, speaker and production notes, or **Add → Script table** for side-by-side narration and visuals. To add or remove rows, put the cursor in a cell and open **Table**. Imported PDF pages remain editable text blocks until their structure is checked against the source.

Choose and order homepage pieces at `/admin/homepage`. Work and Blog each show up to three selections. Edits to a live piece stay private until **Publish changes**. Set a cover through the media library when the image is cleared for publication. Entries without a cover use a typographic card.

## Local application setup

Use **Node.js 24**, selected by `.nvmrc`; `package.json` requires `>=22.13.0`. Next.js 16 has a lower baseline, but the resolved Supabase client and test tooling require a newer runtime. Use the same compatible runtime locally and on hosting. The install is defined by the lockfile:

```bash
npm ci
```

Copy the checked-in example, then replace its placeholders with real project values:

```bash
cp .env.example .env.local
```

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLIC_PUBLISHABLE_KEY
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

These names match `lib/supabase/config.ts` and `app/layout.tsx`. `NEXT_PUBLIC_SUPABASE_ANON_KEY` is a legacy fallback if the publishable variable is absent. Use one public key convention consistently. `.env.local` is gitignored. Never put a secret or service-role key in a `NEXT_PUBLIC_` variable.

```bash
npm run dev
```

Open `http://localhost:3000`. Fonts use `next/font/google`; initial development/build may need network access to fetch font assets. Missing backend configuration permits the public empty state but does not provide a functioning CMS.

## Contact form email

The contact form sends validated messages to Formspree. Set the notification recipient under **Target Email** in the form's settings. Submissions also appear in the Formspree dashboard. The integration needs no Vercel email variables or DNS changes. [Formspree setup](https://help.formspree.io/articles/building-your-form/building-an-html-form/)

The production form ID is set in `lib/contact-email.ts`. Replace it if you deploy a copy of the site with a separate Formspree form. If you restrict submissions by domain in Formspree, allow `chiragmohan.vercel.app`. [Formspree domain settings](https://help.formspree.io/articles/form-and-project-settings/restrict-to-domain)

## Supabase setup and administrator onboarding

Apply these migrations in filename order:

1. `supabase/migrations/202611230001_backend.sql`: profiles, posts (including subtype), tags, associations, media, settings, revisions, RLS, transactional saves and the private `writing-media` bucket.
2. `supabase/migrations/202611230002_media_metadata.sql`: image width/height and `uploaded_by` attribution.
3. `supabase/migrations/202612300001_studio_drafts.sql`: private edits to live pieces, bounded version history and homepage ordering. It only adds to the schema, so apply it **before** deploying the matching code.

For a new hosted project, execute both files in order through the Supabase SQL Editor as project owner, or use the checked-in CLI configuration in `supabase/config.toml`. Check the project's migration history before applying either file. [Supabase CLI workflow](https://supabase.com/docs/guides/local-development/cli/getting-started)

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

Review the linked project and pending migrations before `db push`. If SQL Editor already applied either migration, reconcile CLI migration history before pushing it again.

For a fully local backend, install Docker and use the CLI separately:

```bash
npx supabase start
npx supabase db reset
npx supabase status
```

`db reset` destroys and recreates the **local** database; use it only for disposable development data. Copy the local API URL and public key reported by the CLI into `.env.local`. These local-backend steps are setup instructions, not tested results.

In Supabase Auth, enable email/password authentication and create Chirag's user with a password through the Dashboard. Confirm the user as appropriate; there is no public sign-up. There is no emailed password reset. Copy the user's Auth UUID and run as project owner:

```sql
insert into public.profiles (id, role)
values ('REPLACE_WITH_AUTH_USER_UUID'::uuid, 'admin')
on conflict (id) do update set role = excluded.role;
```

If the password is forgotten, set a new one in the SQL Editor as project owner. It is stored in Supabase Auth, not in an environment variable:

```sql
update auth.users
set encrypted_password = extensions.crypt('NEW_PASSWORD', extensions.gen_salt('bf'))
where email = 'ADMIN_EMAIL';
```

Signing in does not grant admin rights. The application calls `is_admin()` after verifying the user; API roles cannot promote themselves through profiles policies. Disable public signups if the project is solely for this private studio. Visit `/admin/login` using that account.

Configure Auth Site URL and allowed redirects for `http://localhost:3000` and `http://localhost:3000/auth/callback`; add the production origin/callback only when known. Login currently uses email/password; the callback also supports authorization-code session exchange. Never give an ordinary user the admin profile merely to make a test pass. Verify anonymous, ordinary authenticated and admin behavior separately against the actual project.

## Keeping Supabase awake

Supabase pauses Free Plan projects after a week of low activity. `vercel.json` calls `/api/keep-alive` three times a day, and each call makes one small database read. Vercel runs cron jobs only on the production deployment and does not retry failures; check them under the project's Cron Jobs settings. This makes a pause unlikely, but only a paid Supabase plan guarantees against it. If the project does pause, resume it from the Supabase dashboard.

## Importing original writing

The private source bundle contains six PDFs in `work/`, six PNGs, and the inventory at `content-migration/manifest.json`. Place the bundle at those paths to run the extraction, import, or populated visual checks. Read [CONTENT_MIGRATION.md](CONTENT_MIGRATION.md) before import. Python 3 and Poppler (`pdftotext`, `pdfinfo`) support extraction; npm wrappers call the Python scripts. On macOS, Poppler can be installed with `brew install poppler`.

```bash
npm run content:extract
npm run content:import
```

Extraction writes audited artifacts; import without flags is a dry run. Actual import is an explicit maintenance operation:

```bash
npm run content:import -- --apply
npm run content:import -- --apply --upload-media
```

For `--apply`, provide `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` through a trusted shell/secret manager. The Python importer reads process environment directly and does **not** automatically load `.env.local`. These privileged credentials are for maintenance only and are not needed by the normal app or Vercel runtime. Never paste keys into committed commands or files.

The importer uses deterministic IDs, verifies hashes, inserts drafts, skips existing posts and never overwrites editor changes or publishes. Optional image uploads remain private and unassigned. Review original PDFs, page layout, attribution, category, image rights, alt text and captions before publishing. The KK assignment's category is disputed, and several PDF layouts need manual reconstruction.

## Validation commands

These scripts exist in `package.json`; their existence is not evidence they pass:

```bash
npm run typecheck
npm run lint
npm run test
npm run test:e2e
npm run test:visual
npm run test:migration
npm run build
npm start
```

`build` currently uses `next build --webpack`; `start` needs a successful build. Lint is separate because Next.js 16 does not run it during build. Browser tests use `playwright.config.ts`, require installed browsers (`npx playwright install chromium`) and expect an already running server; the config does not start one. The default base URL is `http://localhost:3001`, overridable with `PLAYWRIGHT_BASE_URL`. Start the app in a separate terminal with `npm run dev -- --port 3001`. The optional `PUBLIC_E2E_NO_SUPABASE=1` test flag enables the unconfigured-studio assertion and must be used against a server actually started without Supabase configuration. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` can select an existing Chromium executable. The visual suite uses `playwright.visual.config.ts` and a separate app at port 3002 and fixture server at port 4174; see the verification record for the reference workflow. `npm run test:migration` runs the Python migration suite. `npm run format:check` checks formatting separately.

The verification record lists the executed checks and results. The editor tests mock Server Actions. The PGlite suite executes the migrations in PostgreSQL with local Auth and Storage schema fixtures. [Verification record](docs/VERIFICATION.md)

`npm run test:studio` drives the signed-in studio in a browser. It starts its own app and `scripts/local-backend.mjs`, a disposable stand-in for Supabase that runs the real migrations and access rules in memory. It never contacts the hosted project.

To try the studio by hand the same way, run `npm run backend:local`, then start the app in another terminal and sign in as `writer@example.test` / `local-writer`:

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:4180 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=local npm run dev
```

To run only the editor regression tests:

```bash
npx vitest run tests/editor-autosave.test.tsx tests/editor-nodes.test.tsx
```

## Vercel deployment

Follow [Next.js on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs). Import this repository with the Next.js preset, npm installation and `npm run build`. Select a Node runtime compatible with `.nvmrc` and the lockfile (24 recommended); do not use static export because Auth, Server Actions and private media need a server.

Set the three application variables above in the intended Vercel environment. Use a separate Supabase project for preview/staging where practical; preview builds pointed at production can mutate production content. Set `NEXT_PUBLIC_SITE_URL` to the corresponding canonical origin and configure Supabase Auth redirects. Public variables are bundled at build time, so changing them requires rebuilding. Apply reviewed database migrations independently; builds do not run them automatically.

For a new deployment, verify role permissions, draft isolation, media access, login/logout, autosave, preview and publish/unpublish against its configured Supabase project. Compare reference and app screenshots at mobile, tablet and desktop sizes, including the splash.

## Backups and recovery

Keep `work/` and `content-migration/` in backed-up private storage. Track the database migrations in Git. Back up database data and the actual private `writing-media` objects separately: [Supabase database backups do not include Storage object bytes](https://supabase.com/docs/guides/platform/backups). Review your project's available retention and recovery options rather than assuming a paid backup tier is enabled.

Before bulk imports, destructive maintenance or schema changes, export the database to secured storage and copy the media objects with their paths. Keep Auth/role restoration procedures and secrets in the operator's secure system. Rehearse restoration into an isolated project, verify post/media references and roles, and record the date and result. `revisions` records previous post rows but is not a full backup and cascades away when a post is deleted. Browser recovery is per-browser assistance, not durable storage.

## Project documentation

- [ARCHITECTURE.md](ARCHITECTURE.md): modules, schema, authorization, data flows and current gaps.
- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md): actual Tailwind tokens, primitives, overlays and fidelity exceptions.
- [CMS_GUIDE.md](CMS_GUIDE.md): writing, media, publishing, tags/settings and save/recovery workflow.
- [docs/DEPENDENCIES.md](docs/DEPENDENCIES.md): official dependency and license research.
- [docs/VERIFICATION.md](docs/VERIFICATION.md): release-owner record of executed checks and pending acceptance.
- [CONTENT_MIGRATION.md](CONTENT_MIGRATION.md): extraction/import audit and unresolved source questions.

## License

Copyright © 2026 Chirag Mohan. All rights reserved. See [LICENSE](LICENSE) for ownership and permission terms.
