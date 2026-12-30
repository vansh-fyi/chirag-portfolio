# Design system

The visual authority is `design/index.html`; `design/editor.html` and `design/preview.html` establish the writing and reading experience. This document describes the current implementation, not permission to redesign the references. Screenshot fidelity has not been verified by this documentation task.

## Theme and typography

`app/globals.css` contains the Tailwind 4 import and central `@theme`, including the cursor keyframes. Application styling must use Tailwind utilities and shared components. Do not add CSS Modules, Sass, CSS-in-JS or page stylesheets. GSAP properties and required SVG attributes are allowed.

The stone primitives explicitly preserve the reference hex palette rather than Tailwind 4's default palette values:

| Primitive   | Value     | Primitive   | Value     |
| ----------- | --------- | ----------- | --------- |
| `stone-50`  | `#fafaf9` | `stone-100` | `#f5f5f4` |
| `stone-200` | `#e7e5e4` | `stone-300` | `#d6d3d1` |
| `stone-400` | `#a8a29e` | `stone-500` | `#78716c` |
| `stone-600` | `#57534e` | `stone-700` | `#44403c` |
| `stone-800` | `#292524` | `stone-900` | `#1c1917` |
| `stone-950` | `#0c0a09` |             |           |

| Semantic token                             | Mapping/use                                                            |
| ------------------------------------------ | ---------------------------------------------------------------------- |
| `canvas`, `surface`, `elevated`            | stone-300, stone-200, stone-100                                        |
| `overlay`                                  | stone-950, usually with opacity                                        |
| `ink`, `secondary`, `muted`                | stone-900, stone-700, stone-600                                        |
| `line`, `line-subtle`, `line-strong`       | stone-400, stone-400, stone-500                                        |
| `action`, `action-hover`, `focus`          | stone-900, stone-800, stone-600                                        |
| `success`, `warning`, `error`              | `forest-700`, `ochre-800`, `red-800` (`#28513a`, `#754613`, `#922d29`) |
| `pen-gold`, `pen-highlight`, `pen-outline` | amber-400, amber-200, amber-600 (`#fbbf24`, `#fde68a`, `#d97706`)      |

Prefer `bg-canvas`, `text-ink`, `border-line`, `outline-focus` and status utilities to duplicating raw values. State and contrast still require verification in their actual opacity/context.

`app/layout.tsx` loads fonts through `next/font/google`. `font-serif` uses Newsreader/Georgia for writing and general UI; `font-cursive` uses Caveat for handwritten accents/headings; `font-mono` uses JetBrains Mono for script/editor material. Font variables are `--font-newsreader`, `--font-caveat`, `--font-jetbrains`. No separate complete custom type scale is defined: components use Tailwind's standard type utilities.

| Geometry/motion token     | Value                                  |
| ------------------------- | -------------------------------------- |
| `--container-portfolio`   | 56rem / 896px                          |
| `--container-reading`     | 48rem / 768px                          |
| `--container-intro`       | 42rem / 672px                          |
| `--spacing-header`        | 3.5rem                                 |
| `--spacing-studio-header` | 4rem                                   |
| `--spacing-dialog`        | 90dvh                                  |
| `--radius-control`        | 0.25rem                                |
| `--ease-editorial`        | `cubic-bezier(0.25, 0.46, 0.45, 0.94)` |
| `--animate-cursor-blink`  | 0.75s infinite ease-in-out             |

The named `compact` breakpoint is 22.5rem (360px). Standard Tailwind spacing, radii, shadows and `sm`/`md` breakpoints remain available; a complete bespoke spacing/motion/elevation scale is not yet defined. `Container` adds 24px horizontal gutters. `Grid` is one column, then three at `md` with 24px/32px gaps. Preserve square homepage card images and existing source dimensions. Do not claim every measurement has been extracted into custom tokens.

## Shared components

`lib/utils.ts` supplies `cn` using clsx and tailwind-merge. `components/ui/primitives.tsx` defines reusable components; use their variants before adding route-specific duplicates.

| Component                                     | Contract                                                                           |
| --------------------------------------------- | ---------------------------------------------------------------------------------- |
| `Button`, `ButtonLink`                        | CVA variants `primary`, `secondary`, `ghost`, `danger`, `contact`; primary default |
| `IconButton`                                  | Requires `label`; supplies accessible name/title                                   |
| `Input`, `Textarea`, `Select`                 | Shared `controlClass`, base-size text, border/focus/disabled treatment             |
| `Field`                                       | Visible label, optional hint; pass matching `htmlFor`/control ID                   |
| `Badge`, `Tag`                                | Shared outlined pill; Tag is an alias                                              |
| `Container`                                   | Portfolio width by default; `reading` selects reading width                        |
| `Stack`, `Grid`                               | Shared vertical and responsive grid composition                                    |
| `SectionHeading`, `PageHeading`, `Typography` | Handwritten section title, editorial page title/dek and paragraph                  |
| `Separator`, `EmptyState`                     | Shared boundaries and empty-content feedback                                       |
| `ErrorState`, `LoadingState`, `Skeleton`      | Alert/status semantics and reduced-motion-aware loading                            |
| `Avatar`                                      | Initials, not a fabricated author portrait                                         |

Default buttons and inputs have a minimum 44px height and focus-visible outlines. The `contact` button overrides this with `min-h-0` to preserve the source's approximately 38px treatment; this is not a claim of complete touch-target/accessibility compliance. Use destructive confirmation dialogs before deletion and associate input labels explicitly. Add new reusable presentations here or as documented variants.

`components/ui/overlays.tsx` wraps Radix `Dialog`, `Popover`, `Tooltip`, `Dropdown`, `Checkbox`. Dialogs have `page` and `compact` sizes, titles, descriptions, close buttons and scrollable content; compact dialogs use `max-h-dialog`. The wrapper restores the previous focused element when possible; Radix provides focus/keyboard behavior. Supply an accessible trigger through `asChild` and preserve focus styling. Tooltip delay is 300ms. Overlay defaults are canvas, line borders and Tailwind shadows. These wrappers still need keyboard/mobile testing.

## Article and editor components

`components/content/body.tsx` owns `ArticleBody`, `ScriptCue`, `PullQuote`, `Callout`, `ContentDivider` and `ImageCaption`. `article.tsx` composes article header/byline, cover, body and tags; `detail.tsx` loads public content and metadata. `components/portfolio/archive.tsx` composes shared controls and cards. Reuse these for protected previews rather than creating a second reading layout. `components/editor/rich-editor.tsx` and `lib/editor/extensions.tsx` implement Tiptap controls/node views; local node tests cover JSON/HTML roundtrips and the validation boundary; hosted editing journeys remain to be verified. Canonical inline notes use `note`, with editor-generated unique IDs and validation rejecting duplicates. The public reader also supports legacy `footnote`/`endnote` aliases.

`MediaImage` in `components/ui/media-image.tsx` is the shared private-image treatment. It forces `unoptimized` so `/api/media/[id]` rechecks publication access for every request. `next.config.ts` permits optimizer-local paths only under `/static/**`, excluding private media; bypassing this with the optimizer is rejected. Article covers use joined alt text/dimensions, with legacy geometry fallback.

The studio brand header is sticky at 4rem high (`h-studio-header`), with the “Writing Studio” accent hidden below `sm`. Studio navigation sits below that header and scrolls away; the rich editor toolbar docks at `top-studio-header` to avoid overlap. Preserve this geometry when changing controls or mobile navigation.

## Homepage and splash fidelity

The homepage, archives, About and Contact share `PublicShell`. It uses the homepage's portfolio width, horizontal gutters and 40px top inset. Article details use a reading-width column inside that shell. `ContentCard` uses the same square frame for cover images and for the typographic treatment of entries without covers.

The homepage composes `Navigation`, `Container`, `Introduction`, `FeaturedSection`, `ContactCTA` and `SplashIntro`. Preserve copy, links, anchors, hierarchy and hover behavior. Section headings now link to their archives while retaining their visual treatment. Published CMS selections (at most three per category) replace prototype card data; an empty CMS cannot reproduce the reference's populated card grid. Do not publish unreviewed manuscripts merely to fill it.

The splash retains the source's name typing, blinking cursor, SVG-masked “Creative Writer,” tracked fountain pen, lift, exit and staggered entrance. The inspected sequence uses 85ms letter intervals, pen entry at 1.425s for 350ms, 2.4s writing, 600ms lift, 550ms pause, 700ms exit and 60ms stagger. Timing is centralized in `design-system/motion.ts`. “Chirag Mohan” has 12 characters; the final letter appears at 1.02s, followed by the extra interval tick at 1.105s and 320ms pause, giving the 1.425s handwriting start. It waits for fonts and measures SVG text. Lifecycle cleanup kills animations. Playwright checks the sequence and captures the handwriting stage alongside the reference. See the verification record for results.

Documented implementation differences and accessibility additions:

- Navigation follows the reference flex layout, with a smaller gap below 360px to fit narrow screens.
- Public navigation is `z-40`; splash is `z-50`. Dialog backdrop/content use `z-60`/`z-70`, popovers/tooltips/dropdowns `z-80`, and the root skip link `z-90`. This keeps navigation below the splash and accessibility controls above it; source stacking is not reproduced literally.
- The splash has a real skip button and click-to-enter; Escape/Enter/Space dismiss it. Tab dismisses immediately. Reduced motion bypasses it and a 12-second failsafe releases it. Without JavaScript the splash stays hidden so public content remains accessible. Repeat visits within the same loaded module skip it; this is not a persistent cross-session preference.
- Decorative splash content is hidden from assistive technology; the root has a skip-to-content link. Smooth scroll is disabled for reduced motion. These additions are implementation behavior, not a completed accessibility audit.

Do not report homepage fidelity as accepted until screenshots at mobile/tablet/desktop widths, keyboard entry/skip and a normal-motion recording have been compared with `design/index.html`. Track any further differences explicitly.

Visual/reference acceptance and current browser outcomes belong in [docs/VERIFICATION.md](docs/VERIFICATION.md). Do not infer acceptance from source completeness or passing unit/build checks.

## Studio components

The editor follows `design/editor.html`: one docked toolbar, a dark selection bar, a dark block menu and a `+`/grip gutter. `EditorToolbar`, `SelectionTools` and `BlockMenu` implement these. `Popover` takes `tone="dark"` for block menus; `AnchoredPanel` places the same panel at the text cursor. `Dialog` accepts a `footer` that stays in view. `AutoTextarea` grows with its text and sets its own height, the one inline measurement Tailwind cannot express across browsers. The `studio` container (64rem) is for editor chrome only; text stays at `reading`.
