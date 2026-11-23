# Dependency decisions and official references

Research checkpoint: 23 November 2026. Versions below come from the inspected `package-lock.json`, not a claim that they are the latest available or that compatibility has passed testing. `package.json` uses major-compatible ranges; npm's lockfile controls repeatable installation.

## Runtime and compatibility

Use npm and Node 24 selected by `.nvmrc`; the package engine floor is `>=22.13.0`. [Next.js 16 documentation](https://nextjs.org/docs/app/guides/upgrading/version-16) specifies Node 20.9+ and TypeScript 5.1+, but the resolved `@supabase/supabase-js` declares Node `>=22.0.0`. Next's baseline alone is insufficient for this lockfile. React and React DOM must remain aligned. [React's version guide](https://react.dev/versions) explains the current documentation/version policy.

The app runs `next dev`; production builds explicitly select `next build --webpack`. [Next's installation guide](https://nextjs.org/docs/app/getting-started/installation) notes that Next 16 build no longer runs lint automatically. `npm run lint` is a separate gate. No changes to packages or lockfile were made by this documentation task.

## Main libraries

| Library / resolved version                                                | Use and official documentation                                                                                                                                                                  | License                                                                                                                             |
| ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Next.js 16.4.6                                                            | App Router, server rendering, Server Actions and metadata; [installation](https://nextjs.org/docs/app/getting-started/installation)                                                             | [MIT](https://github.com/vercel/next.js/blob/canary/license.md)                                                                     |
| React / React DOM 19.3.1                                                  | Components and interactive studio; [versions](https://react.dev/versions)                                                                                                                       | [MIT](https://github.com/facebook/react/blob/main/LICENSE)                                                                          |
| Tailwind CSS 4.3.5                                                        | Utilities and central `@theme`; [theme variables](https://tailwindcss.com/docs/theme)                                                                                                           | [MIT](https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE)                                                                |
| Tiptap core 3.35.0 and 3.x extensions                                     | ProseMirror rich text; [React installation](https://tiptap.dev/docs/editor/getting-started/install/react), [Next.js integration](https://tiptap.dev/docs/editor/getting-started/install/nextjs) | [MIT for open-source editor](https://github.com/ueberdosis/tiptap/blob/main/LICENSE.md)                                             |
| GSAP 3.15.1                                                               | Source fountain-pen/typewriter sequence; [documentation](https://gsap.com/docs/v3/)                                                                                                             | [GSAP Standard License](https://gsap.com/community/standard-license/), not MIT                                                      |
| Radix dialog 1.3.1; individual checkbox/dropdown/popover/tooltip packages | Accessible interaction primitives, composed in `components/ui/overlays.tsx`; [introduction](https://www.radix-ui.com/primitives/docs/overview/introduction)                                     | [MIT](https://github.com/radix-ui/primitives/blob/main/LICENSE)                                                                     |
| Zod 4.6.7                                                                 | Mutation/content boundary schemas; [Zod 4](https://zod.dev/)                                                                                                                                    | [MIT](https://github.com/colinhacks/zod/blob/main/LICENSE)                                                                          |
| Supabase JS 2.119.2 + SSR 0.8.0                                           | PostgreSQL/Auth/Storage and cookie-aware clients; [SSR client guidance](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs)             | [JS MIT](https://github.com/supabase/supabase-js/blob/master/LICENSE), [SSR MIT](https://github.com/supabase/ssr/blob/main/LICENSE) |
| Sharp 0.35.5                                                              | Server-side image format inspection, pixel decoding and dimensions; [input metadata](https://sharp.pixelplumbing.com/api-input/), [installation](https://sharp.pixelplumbing.com/install/)      | [Apache-2.0](https://github.com/lovell/sharp/blob/main/LICENSE)                                                                     |

These choices follow the project requirements. Tiptap avoids a custom `contenteditable` engine; Radix supplies overlay focus/keyboard behavior; Zod validates untrusted inputs; GSAP preserves the original animation instead of replacing it. Supabase clients use public keys plus authenticated sessions and RLS; importing content with privileged credentials is a separate CLI operation.

Tiptap's open-source editor is distinct from paid services/extensions. The manifest uses public `@tiptap/*` packages for StarterKit, image, bubble/floating menus and React drag handle; no paid cloud or collaboration service is needed for the implemented core workflow. With Next SSR, follow Tiptap's guidance for client editor initialization (`immediatelyRender: false`) and ensure extension names/JSON stay aligned with the shared renderer. The studio uses these packages through its rich editor, custom script/callout/note nodes and media chooser; hosted journey verification remains separate.

GSAP's license permits normal website/application use without charge, but includes restrictions on competing visual animation builders. It is a deliberate exception to a blanket open-source assumption, required by the supplied animation. Retain the actual license and review it if the product scope changes; do not label the full dependency tree MIT. See the [current Standard License](https://gsap.com/community/standard-license/).

Supabase SDK licenses do not determine hosted service pricing, quotas or backup retention. Core development does not require a paid editor tier; hosting/storage costs and operational requirements depend on the chosen infrastructure. [Database backup documentation](https://supabase.com/docs/guides/platform/backups) explicitly distinguishes database backups from Storage object bytes.

## Supporting tools

The manifest also includes Lucide React, class-variance-authority, clsx, tailwind-merge, Sonner and `server-only`. These support icons, variants, class merging, feedback and server boundaries; they do not add a second UI or editor engine. TypeScript, ESLint 9/Next config, tsx, Playwright and Vitest provide development tooling. Font use is through Next fonts; preserve upstream font license notices when distributing assets.

PDF extraction uses installed Poppler commands with Python standard-library scripts. It preserves layout/code-block text and page evidence rather than claiming automatic semantic recovery of every PDF style. Poppler is an external tool, not an npm runtime dependency; its licensing and distribution should be reviewed separately if bundling it into a deliverable.

## Audit and verification status

Vitest was upgraded to **4.1.12** to address reported vulnerabilities. The implementation audit reported that the post-upgrade package audit found **zero vulnerabilities**. This result is a checkpoint for that dependency tree, not a guarantee about future advisories. Consult the [official migration guide](https://vitest.dev/guide/migration/) for breaking configuration/API changes.

ESLint **9.39.5** is retained despite its deprecation notice. A compatibility trial with ESLint 10 failed because Next **16.4.6**'s bundled React/import/JSX accessibility plugins have peer ranges that do not support 10, and lint crashed. The supported compatibility choice is ESLint 9 until Next's plugin chain supports 10. No force flags or dependency overrides are used to bypass those constraints. Reassess on a coordinated Next/tooling upgrade.

The test stack includes `@testing-library/react` 16.3.3 and jsdom 29.1.1 (MIT) for hook/node tests, PGlite 0.5.17 (Apache-2.0) for PostgreSQL policy tests, and Axe Playwright 4.14.0 (MPL-2.0) for browser accessibility checks. Sharp is server-side and must retain its native dependencies when packaging for the target host; install per the official platform guidance. Editor test files select jsdom explicitly and mock Server Actions; they do not exercise external Supabase.

Before release, run:

```bash
npm ci
npm audit
npm audit --omit=dev
npm run typecheck
npm run lint
npm run test
npm run test:e2e
npm run build
```

Review advisory paths and lockfile changes before selecting upgrades. Do not apply `npm audit fix --force` without assessing major-version effects. The implementation audit reported zero known vulnerabilities after the Vitest upgrade, and the team reports passing tests/typecheck/lint/build after the fixes. Exact commands, counts and dated results belong in the release-owner [verification record](VERIFICATION.md), rather than duplicated transient checkpoints here.

Editor actions are mocked; local PGlite tests execute both migrations with Supabase schemas/roles bootstrapped. These do not establish hosted Auth/Storage/PostgREST integration. Visual/reference and public-browser acceptance are still being finalized; live Supabase integration and deployment remain pending.
