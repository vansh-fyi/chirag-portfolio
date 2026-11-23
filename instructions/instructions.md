# MASTER AGENT INSTRUCTIONS

## Chirag Mohan: Creative Writing Portfolio, Publishing Studio and CMS

### 1. Your role and mission

You are the lead software architect, frontend engineer, design systems engineer, and CMS developer responsible for delivering a complete, production-ready portfolio and publishing platform for **Chirag Mohan, a creative writer and scriptwriter**.

Your responsibility is to independently inspect the supplied repository, understand the HTML design references, research existing open-source libraries, make sound architectural decisions, and implement a complete website.

This is not a request to produce a visual concept or disconnected frontend mockup.

The final product must be a functioning website with a reusable design system, a secure administration interface, a database-backed publishing workflow, media management, and a reliable deployment path.

**Guiding principle: Reuse established libraries wherever they solve the problem well. Do not reinvent existing infrastructure, components, editors, authentication systems, or other common functionality.**

### 2. Primary project requirements

Build the application using:

- Next.js with the App Router
- React and TypeScript, using strict typing
- Tailwind CSS for the entire application styling system
- Supabase for PostgreSQL, authentication, and file storage
- A reusable component architecture with a formal design system
- An established React-compatible rich-text editing library
- Established animation, form, validation, and accessibility libraries where appropriate

Use currently supported, compatible package versions. Check official documentation before installation.

Do not automatically install the newest major version of every package if compatibility problems are known.

Avoid unnecessary dependencies, paid services, or overlapping libraries.

The website should be maintainable by another developer without requiring knowledge of the original HTML implementation.

### 3. Source materials and priority

First inspect the complete repository before making changes.

The main reference files are:

**index.html**

The authoritative design reference for the homepage. Treat it as the visual and interaction specification.

**editor.html**

The reference for the administration writing experience, editorial controls, and publishing workflow.

**preview.html**

The reference for individual work and blog reading pages.

**work/**

Contains Chirag's existing creative and professional writing samples, including their supporting assets.

**design/**

If present, inspect it for supplementary visual materials, specifications, assets, or components.

**README.md and other project documentation**

Read these before deciding on the application structure.

Also inspect any additional reference files, images, writing documents, and existing directory conventions.

Do not assume that the HTML files and the content folders represent a complete production architecture.

The HTML files are design references. Their current storage and editing methods must be replaced with production-grade implementations.

#### Source precedence

1. Explicit requirements in this instruction document
2. Homepage visual and animation behavior from index.html
3. Shared visual language established by the HTML files
4. Editor functionality and visual direction from editor.html
5. Article presentation from preview.html
6. Supporting design documentation
7. Established UX, accessibility, and engineering practices

If a source conflicts with a requirement, document the conflict and follow the higher-priority instruction.

### 4. Absolute design constraints

The homepage must be an extremely close visual and behavioral reproduction of the supplied index.html.

Do not redesign the homepage.

Do not reinterpret its typography, content spacing, visual hierarchy, navigation, background, work grid, blog grid, or opening animation.

Preserve:

- Layout and content structure
- Colors and contrast
- Typography and font weights
- Container widths
- Section spacing
- Image ratios
- Card arrangements
- Visual hierarchy
- Hover interactions
- Animation sequence and timing
- Responsive behavior
- Navigation and anchor behavior
- Contact section

The existing homepage is the target, not merely a starting point.

Minor changes are permitted only to address genuine accessibility issues, responsive defects, browser compatibility problems, or broken behavior.

Any such change must preserve the visual identity.

Other pages may be refined and improved while remaining faithful to the same visual language.

### 5. Homepage opening animation

This animation is a defining part of the portfolio and must be faithfully reconstructed.

The current sequence in index.html includes:

1. A full-screen stone-colored splash.
2. The name "Chirag Mohan" appearing through a typewriter animation.
3. A blinking cursor.
4. A handwritten "Creative Writer" subtitle.
5. An SVG fountain pen that follows the writing animation.
6. A controlled pause after the handwriting finishes.
7. A transition that dismisses the splash.
8. Staggered introduction of homepage content.
9. A click-anywhere skip interaction.

Preserve the provided SVG geometry, handwriting treatment, timing, and animation character.

Use GSAP through its maintained package rather than relying on CDN scripts.

The animation must:

- Run reliably in Next.js.
- Avoid hydration mismatches.
- Clean up animations and listeners on unmount.
- Prevent duplicate animation execution.
- Work with responsive layouts.
- Support users who prefer reduced motion.
- Allow keyboard-accessible skipping.
- Never trap navigation or prevent access to content.
- Avoid showing the splash repeatedly during ordinary client-side navigation.

Do not replace the custom fountain pen sequence with a generic loading spinner, fade-in, typing library preset, or unrelated animation.

A reusable SplashIntro component should contain the complete behavior.

### 6. Visual identity and design system

The design direction is editorial, literary, restrained, and typographic.

The website should resemble a carefully typeset collection of a writer's work.

It must not resemble a generic SaaS dashboard, startup landing page, or conventional agency template.

#### Typography

Use the typefaces established by the references:

- Newsreader: Primary literary typography
- Caveat: Handwritten section headings and expressive accents
- JetBrains Mono: Script cues, editorial metadata, and other technical writing elements

Load fonts using the recommended Next.js font mechanism where supported.

Define font families centrally.

Do not use arbitrary fallback font combinations throughout the application.

#### Color system

The existing design uses a warm, neutral stone palette.

Extract exact colors and opacity treatments from the HTML references.

Create two token layers.

**Primitive tokens**

Define the raw values for:

- Color
- Font family
- Font size
- Font weight
- Line height
- Letter spacing
- Spacing
- Border width
- Radius
- Shadows
- Animation durations
- Easing curves
- Breakpoints
- Z-index layers

**Semantic tokens**

Map these primitives to functional roles such as:

- background.canvas
- background.surface
- background.elevated
- background.overlay
- foreground.primary
- foreground.secondary
- foreground.muted
- border.default
- border.subtle
- border.strong
- action.primary
- action.secondary
- action.hover
- focus.ring
- status.success
- status.warning
- status.error

Do not hardcode primitive color values across individual components.

Semantic tokens should control the visual presentation.

Use the Tailwind version's supported theme and token facilities.

#### Spacing and sizing

Establish consistent scales for:

- Vertical rhythm
- Horizontal spacing
- Content gutters
- Paragraph spacing
- Headings
- Section separation
- Cards
- Navigation
- Buttons
- Form controls
- Modals
- Editor blocks
- Reading layouts

The homepage's exact dimensions take precedence over a generic spacing scale. Represent any unique homepage measurements through named design tokens or reusable component variants.

#### Component architecture

Build a documented component library containing reusable UI elements such as:

- Button
- IconButton
- Link
- Input
- Textarea
- Select
- Checkbox
- Dialog
- Popover
- Dropdown
- Tooltip
- Badge
- Tag
- Separator
- Avatar
- Toast
- Skeleton
- EmptyState
- ErrorState
- LoadingState
- Container
- Stack
- Grid
- Typography
- SectionHeading
- PageHeading
- Navigation
- Footer
- Image
- ImageCaption
- WorkCard
- BlogCard
- ContentCard
- ArticleHeader
- ArticleBody
- ArticleMetadata
- ScriptCue
- PullQuote
- Callout
- ContentDivider
- MediaPicker
- RichTextToolbar

These should have documented variants and consistent props.

Use existing accessible primitives, preferably Radix UI or another compatible, maintained library, where appropriate.

Use class-variance-authority or an equivalent maintained library for component variants, if useful.

Use a standard class merging utility rather than creating a custom styling framework.

#### Strict component rule

**No page should directly recreate components that already belong to the design system.**

Pages may compose design-system components, but must not implement their visual structure independently.

Do not duplicate buttons, typography, cards, navigation, labels, modals, article formatting, or form controls across pages.

If a reusable design need emerges, create or extend a component or variant.

Keep route files focused on composition, data fetching, and routing.

The design system must be the foundation of both the public website and the CMS.

### 7. Styling restrictions

Tailwind CSS is the exclusive application styling system.

Do not use:

- CSS Modules
- Styled Components
- Emotion
- Sass
- SCSS
- Separate page-specific CSS files
- Inline style objects for ordinary styling
- Legacy global selector-based page styling
- Custom CSS as a substitute for Tailwind utilities

Use Tailwind utility classes, theme tokens, variants, and supported arbitrary selectors.

A minimal global Tailwind entry file and theme declarations are permitted where required by the framework.

Complex animation values may be controlled by GSAP when necessary.

Native SVG markup and attributes are permitted for the supplied fountain pen animation.

Use Tailwind-supported arbitrary values only when they represent a documented design requirement. Do not scatter unexplained arbitrary values throughout the project.

Third-party components may ship with their own internal styling, but the application's customization must remain aligned with the Tailwind design system.

If a requested visual behavior genuinely cannot be implemented under these constraints, document the limitation before introducing an exception. Do not silently bypass the styling rules.

### 8. Public website structure

Implement the following public routes:

- `/` : Homepage
- `/work` : Full professional portfolio archive
- `/work/[slug]` : Professional work detail
- `/blog` : Personal writing archive
- `/blog/[slug]` : Personal writing detail
- `/about` : Extended author information, if justified by the provided content
- `/contact` : Contact and collaboration information

Preserve the homepage's existing anchor-based navigation and section structure.

The dedicated archive routes should extend the homepage rather than replace its sections.

#### Homepage

Reproduce index.html exactly at the visual and interaction level.

The page contains:

- Opening animation
- Navigation
- Chapter I introduction
- Author biography
- Passions
- Projects
- My Works
- My Blog
- Collaboration CTA
- Contact interaction

Featured Works and Blog entries must eventually be retrieved from Supabase.

Allow Chirag to choose featured entries and their ordering in the CMS.

Do not hardcode the homepage portfolio entries after migration.

#### Works archive

Show professional and commercial writing.

Support:

- Cover image
- Title
- Short description
- Tags
- Content type
- Publication date
- Search
- Filtering by writing type or tags
- Pagination or progressive loading
- Featured ordering

Keep the same image ratio, typography, and card behavior established on the homepage unless a documented design improvement requires a variant.

#### Blog archive

Show personal writing, fiction, reflections, essays, and experimental creative work.

Use the same component family as Works.

The two archives must remain editorially separate, even if they share database structures and UI components.

Do not mix the categories without explicit CMS configuration.

#### Individual writing pages

Use preview.html as the primary reference.

Improve the reading experience without abandoning its appearance.

Include:

- Work or Blog category
- Optional subtype
- Title
- Subtitle or dek
- Author
- Published date
- Reading time
- Cover image
- Image caption
- Full formatted article
- Scriptwriting blocks when applicable
- Footnotes and endnotes
- Tags
- Related writings
- Contact CTA

Provide a comfortable reading width and clear typographic hierarchy.

Pages must render content from the database rather than relying on hardcoded story dictionaries or URL query parameters.

### 9. Content classification

There are two primary editorial categories.

**Work**

Professional, commissioned, commercial, assignment-based, or portfolio-relevant writing.

Examples from the references include:

- ORS discovery reel script
- Zain Anwar crime-story monologue
- Metal straws brand reel script

**Blog**

Personal writing and self-directed creative exploration.

Examples include:

- The Toughest Choice
- Dadi Saves the Slum
- Personal essays
- Fiction
- Reflections

These examples describe the intended editorial distinction, not a rigid classification system.

Allow Chirag to reclassify individual entries through the CMS.

Tags and subtypes must remain independent of the primary category.

A script, essay, fiction piece, or monologue should not require a separate database table.

### 10. CMS purpose

Chirag must be able to independently operate the website without editing source files, using Git, writing SQL, or deploying code for routine content updates.

The CMS is a first-party administration interface built inside the Next.js application.

It must use the same visual language and design system as the public website.

However, usability takes priority over decorative effects in the administration area.

The CMS should feel like a quiet writing studio, not an enterprise dashboard.

### 11. CMS routes

Implement a protected administration area:

- `/admin/login`
- `/admin`
- `/admin/content`
- `/admin/content/new`
- `/admin/content/[id]/edit`
- `/admin/media`
- `/admin/tags`
- `/admin/settings`

The structure may use Next.js route groups internally.

The administration index should show:

- Drafts
- Published content
- Scheduled content, if implemented
- Recent updates
- Quick actions
- Content search
- Content filtering

The content manager must support creating, editing, deleting, archiving, publishing, unpublishing, and duplicating entries.

Provide a clear confirmation step for destructive actions.

### 12. Writing editor

Use editor.html as the primary interaction reference.

Do not rebuild a rich-text editing engine from raw contenteditable elements.

Use Tiptap, its supported extensions, and the underlying ProseMirror ecosystem.

Research maintained extensions before writing custom functionality.

Preserve the editor's principal visual features:

- Sticky site header
- Editorial formatting toolbar
- Work or Blog selector
- Word count
- Reading-time indicator
- Save action
- Floating selection toolbar
- Writing canvas
- Cover image and caption
- Title and subtitle fields
- Tag editing
- Block insertion menu
- Block drag handles
- Preview interaction
- Save confirmation

#### Editor formatting

Support:

- Paragraphs
- H1 through H6 where valid
- Bold
- Italic
- Underline
- Links
- Ordered lists
- Unordered lists
- Blockquotes
- Horizontal dividers
- Images
- Image captions
- Callouts
- Script cue blocks
- Footnotes
- Endnotes

Use appropriate existing editor extensions for each feature.

For blocks without a maintained suitable extension, build a small custom Tiptap node extension rather than a separate editing framework.

Preserve the reference's ability to reorganize content blocks.

Support keyboard commands and conventional editing behavior.

#### Script cue blocks

Chirag is a scriptwriter.

Script cues should be treated as first-class structured content rather than visually formatted paragraphs.

A script cue may contain:

- Cue type
- Speaker
- Dialogue or action
- Visual instruction
- Optional production note

Render these using a dedicated design-system component.

Store the information as structured rich-text nodes.

#### Footnotes and endnotes

Implement stable references, editing, and reading behavior.

Footnotes must link to their corresponding notes.

Use accessible numbering and anchors.

Do not treat footnotes as plain superscript text with no reference relationship.

#### Autosave

Autosave after a reasonable idle interval.

Display the current saving state:

- Unsaved changes
- Saving
- Saved
- Save failed

Provide an explicit Save action as well.

Autosave must persist to Supabase.

Local browser storage may be used as a recovery layer, but never as the primary content database.

Avoid overwriting newer changes with stale autosave responses.

Warn before closing the editor when unsaved changes cannot be recovered.

#### Preview

Provide a preview using the actual public article renderer.

The preview should reflect unsaved editor state without making it publicly accessible.

Avoid implementing a second, independent preview layout.

The existing modal preview experience may be preserved, but it should use shared rendering components and secure draft data.

#### Publishing workflow

Support:

- Draft
- Published
- Archived

Scheduling is optional for the first production version, but if included, it must have a real scheduled publication mechanism.

A scheduled timestamp alone is not sufficient unless the public visibility logic and cache behavior are correct.

Support publication date editing, slug management, and featured content selection.

### 13. Media management

Use Supabase Storage.

Chirag must be able to:

- Upload images
- Add cover images
- Insert images within writing
- Replace images
- Edit alt text
- Edit captions
- Select previously uploaded images
- Remove unused assets
- View image details
- Reuse images across entries

Provide drag-and-drop upload and a standard file picker.

Use a maintained upload library or established browser file APIs where appropriate.

Do not invent an image-processing framework.

Validate file type, size, and ownership.

Use safe storage paths and generated unique identifiers.

Preserve original assets when importing existing content.

Generate optimized display variants using supported tooling where appropriate.

Use Next.js image handling for public images where compatible.

Prevent deleting a shared image without warning that other published entries use it.

Use meaningful alt text rather than automatically copying filenames into public image descriptions.

### 14. Supabase architecture

Supabase is the backend system of record.

Use:

- Supabase PostgreSQL
- Supabase Auth
- Supabase Storage
- Row Level Security
- Supabase migrations
- Official Supabase client libraries
- Supported server-side authentication helpers

Do not build a custom authentication or file-storage system.

Never expose service-role credentials to browser code.

Use secure server-side permission checks for all administration operations.

#### Suggested data model

Create a schema with the following core entities.

**profiles**

- id
- display_name
- email
- avatar_path
- role
- created_at
- updated_at

**posts**

- id
- title
- slug
- subtitle
- excerpt
- category
- subtype
- content_json
- cover_media_id
- cover_caption
- status
- featured
- featured_order
- published_at
- created_at
- updated_at
- author_id
- seo_title
- seo_description

**tags**

- id
- name
- slug

**post_tags**

- post_id
- tag_id

**media**

- id
- storage_path
- original_filename
- mime_type
- file_size
- width
- height
- alt_text
- caption
- uploaded_by
- created_at

**site_settings**

- key
- value
- updated_at

Consider a revision-history table to support recovering prior published or draft versions.

Do not add unnecessary tables without a clear use case.

Use constraints, foreign keys, unique indexes, and other database safeguards.

Use appropriate enums or validated text constraints for category and status.

Store rich-text editor documents in a structured JSON-compatible form, preferably JSONB.

Use a stable schema for custom editor nodes.

Validate content on the server before saving and render it through an allowlisted component system.

Never trust raw HTML from the editor.

#### Authentication

The website initially needs one primary administrator, Chirag.

Use Supabase Auth and server-side role verification.

Public users should never be able to create or modify published content.

A single-owner architecture is acceptable, but authorization must not depend on a hardcoded client-side email check.

#### RLS policies

Implement and test policies so that:

- Anonymous visitors can read published content.
- Anonymous visitors cannot read drafts or archives.
- Anonymous visitors cannot modify content.
- Authorized administrators can manage entries.
- Authorized administrators can manage media.
- Ordinary authenticated users do not automatically receive administration access.
- Drafts remain private.
- Private storage assets cannot be retrieved through guessed paths.

Document every policy and its purpose.

### 15. Content migration

The existing content in the work directory must be examined before building the import process.

Inspect the real files and identify their formats.

Do not assume every folder represents a single article.

Do not assume every image is a cover.

Do not treat the text displayed in the prototype HTML as the full and final contents of each writing sample.

Construct an import manifest that records:

- Source path
- Title
- Suggested primary category
- Suggested subtype
- Content file
- Associated image files
- Proposed cover image
- Tags, when available
- Import status
- Missing information or ambiguity

Use existing document parsers and conversion libraries wherever practical.

Preserve source writing faithfully.

Do not rewrite, summarize, or invent Chirag's creative work during import.

Retain paragraph breaks, headings, dialogue, script formatting, and other meaningful structure.

If a file cannot be reliably parsed, mark it for manual review.

Prefer reversible and idempotent imports.

The import process must not create duplicate articles when rerun.

Never silently delete the original content folders.

### 16. Application architecture

Use the Next.js App Router.

Separate:

- Route composition
- Shared UI components
- Feature components
- Database access
- Authentication
- Validation
- Rich-text editor configuration
- Rich-text rendering
- Storage operations
- Server mutations
- Design tokens
- Tests

Keep server-only logic out of client bundles.

Prefer React Server Components for public content and server-rendered pages.

Use client components only where interactivity requires them.

Use typed server actions or route handlers for mutations, with input validation and authorization.

Use Zod or another established validation library.

Use generated Supabase database types where possible.

Do not create elaborate abstractions for a one-person publishing site.

Design for maintainability rather than maximum architectural complexity.

#### Suggested conceptual organization

- `app/` for routes and layouts
- `components/ui/` for foundational design components
- `components/layout/` for site layout
- `components/portfolio/` for portfolio features
- `components/editor/` for editor features
- `components/content/` for article presentation
- `lib/supabase/` for database clients
- `lib/auth/` for authorization helpers
- `lib/content/` for content utilities
- `lib/validation/` for schemas
- `lib/editor/` for rich-text configuration
- `design-system/` or an equivalent location for tokens and documentation
- `supabase/migrations/` for database migrations
- `scripts/` for import and maintenance scripts
- `tests/` for test suites

Adjust this structure where the actual repository or current framework conventions warrant it.

### 17. Library selection policy

Before building any functionality, research existing libraries.

Preferred candidates include:

| Need               | Preferred solution           |
| ------------------ | ---------------------------- |
| Framework          | Next.js App Router           |
| Styling            | Tailwind CSS                 |
| Accessible UI      | Radix UI primitives          |
| Component variants | class-variance-authority     |
| Icons              | Lucide React                 |
| Animation          | GSAP                         |
| Rich-text editing  | Tiptap                       |
| Drag-and-drop      | dnd-kit where necessary      |
| Backend            | Supabase                     |
| Authentication     | Supabase Auth                |
| Validation         | Zod                          |
| Forms              | React Hook Form where useful |
| Notifications      | Sonner or equivalent         |
| Testing            | Vitest and Playwright        |
| Image rendering    | Next.js Image                |

These are preferred candidates, not permission to install every library automatically.

Verify versions, licensing, accessibility, compatibility, and current maintenance status.

Reuse Tiptap's own drag handles and editor integrations rather than adding a second drag-and-drop library without a clear reason.

Reuse framework-native features when adding a library offers little benefit.

Avoid overlapping state-management solutions.

Do not create custom code for solved problems unless the existing choices are unsuitable and the reason is documented.

Prefer maintained open-source dependencies with no mandatory paid subscription for core functionality.

### 18. SEO and content discovery

Implement:

- Page-specific titles and descriptions
- Canonical URLs
- Open Graph metadata
- Social preview images
- XML sitemap
- Robots configuration
- Article structured data where applicable
- Author metadata
- Semantic heading hierarchy
- Descriptive image alt text
- Stable readable slugs
- Proper status codes

Unpublished drafts must not appear in public sitemaps or search results.

Use Next.js metadata capabilities rather than introducing another SEO framework unnecessarily.

### 19. Accessibility

The site must be keyboard-accessible and screen-reader friendly.

Provide:

- Semantic landmarks
- Visible focus indicators
- Accessible menus and dialogs
- Correct form labels
- Accessible image descriptions
- Meaningful link names
- Error messaging
- Logical focus movement
- Escape-to-close modal behavior
- Reduced-motion support
- Correct heading order

The splash must have an accessible skip mechanism.

Animations must not prevent access to the page.

Use accessibility checks alongside automated and manual browser testing.

### 20. Performance and reliability

Target strong Core Web Vitals without compromising the reference design.

Pay special attention to:

- Font loading
- Image sizing
- Layout stability
- Animation performance
- Database query efficiency
- Content caching
- Public page rendering
- Bundle size
- Editor loading

Keep the editor out of the normal public website bundle.

Avoid loading rich-text editing code on public reading pages.

Use server-rendered public content where appropriate.

Set up reliable cache invalidation following publication changes so that newly published writing appears without requiring a new deployment.

Do not sacrifice data correctness for aggressive caching.

### 21. Testing requirements

Implement automated and manual tests.

#### Unit tests

Cover:

- Slug generation
- Reading-time calculation
- Word counting
- Content validation
- Content classification
- Rich-text serialization
- Custom editor nodes
- Utility functions

#### Integration tests

Cover:

- Supabase CRUD operations
- Authentication and authorization
- Publishing transitions
- Media handling
- Draft saving
- Tag relationships
- Public content visibility

#### Browser tests

Use Playwright or a comparable established solution.

Test:

- Homepage loads
- Splash completes
- Splash can be skipped
- Homepage navigation works
- Works and Blog remain distinct
- Article pages display correctly
- Login works
- Protected routes reject unauthorized visitors
- Drafts can be created
- Drafts persist after refresh
- Images upload successfully
- Published entries become public
- Unpublished entries disappear from public pages
- Editor preview matches article rendering
- Responsive layouts work

#### Visual regression

Treat index.html as the homepage baseline.

Capture reference screenshots at defined viewport sizes.

Compare:

- Splash states
- Completed homepage
- Navigation
- Introduction
- Works
- Blog
- Contact section

Document intentional differences.

Do not silently accept substantial visual regressions.

### 22. Responsive behavior

Test at representative widths including:

- 375px mobile
- 768px tablet
- 1024px laptop
- 1440px desktop

The homepage must follow the responsive behavior implied by the source.

Other pages may be improved where necessary.

Ensure:

- No unintended horizontal scrolling
- Readable text widths
- Stable image ratios
- Accessible mobile navigation
- Usable editor controls
- Proper toolbar behavior
- Functional image upload on mobile
- Non-clipped dialogs
- Responsive drag handles or equivalent accessible reordering controls

### 23. Deployment and environment

Prepare the application for deployment on a Next.js-compatible hosting platform, preferably Vercel unless the repository indicates another destination.

Use environment variables for configuration.

Provide an `.env.example` containing only placeholder values.

Document:

- Required Supabase configuration
- Authentication setup
- Database migrations
- Storage buckets
- RLS configuration
- Development setup
- Production deployment
- Environment variables
- Import execution
- Backup and recovery
- Administrator onboarding

Never commit secrets or live credentials.

If Supabase credentials are unavailable, implement the integration using documented environment variables and provide a reproducible setup procedure.

Do not fabricate a successful live connection.

### 24. Required documentation

Create or update:

**README.md**

Explain how to install, run, configure, test, and deploy the project.

**ARCHITECTURE.md**

Explain framework choices, feature structure, data flow, and Supabase integration.

**DESIGN_SYSTEM.md**

Document primitive tokens, semantic tokens, typography, component variants, spacing, and usage rules.

**CMS_GUIDE.md**

Explain how Chirag logs in, writes articles, uploads images, saves drafts, and publishes.

**CONTENT_MIGRATION.md**

Document source materials, import mappings, skipped files, errors, and reimport procedures.

**AGENTS.md**

Provide concise project-specific instructions for future coding agents.

Include commands, component reuse rules, visual fidelity requirements, styling restrictions, and the required verification process.

### 25. Development workflow

Work in ordered phases.

#### Phase 1: Repository audit

Inspect all available source files.

Identify existing assets, writing content, layouts, animations, and dependencies.

Produce an inventory and implementation plan.

#### Phase 2: Architecture and dependency research

Verify current official documentation.

Select dependencies.

Establish the data model, route architecture, editor approach, and component strategy.

Record major decisions briefly.

#### Phase 3: Design system

Create primitive and semantic tokens.

Implement foundational components.

Establish typography, layout primitives, component variants, and reusable patterns.

The design system must exist before individual pages are built.

#### Phase 4: Homepage reproduction

Implement the supplied homepage using the design system.

Reconstruct the animation.

Validate visual fidelity before proceeding.

Do not redesign the reference.

#### Phase 5: Public content pages

Build archive pages and reusable article rendering.

Connect the presentation layer to typed content interfaces.

#### Phase 6: Supabase

Implement the database, migrations, authentication, storage, and policies.

Verify authorization.

#### Phase 7: CMS

Build the administration interface and rich-text editor.

Implement drafts, publishing, previews, tags, and media management.

#### Phase 8: Existing content migration

Import Chirag's existing writing and images.

Review uncertain mappings.

Check formatting and image references.

#### Phase 9: Quality assurance

Run builds, linting, type checks, tests, accessibility checks, and visual comparisons.

Fix defects.

#### Phase 10: Delivery

Prepare documentation, deployment configuration, and final handoff.

### 26. Definition of done

Do not declare the project complete until all applicable conditions are satisfied.

- Homepage closely matches the HTML reference.
- The startup animation behaves like the original.
- All public routes are functional.
- The design system is implemented and documented.
- Public components use the design system.
- The application uses Tailwind for styling.
- Work and Blog content are managed separately.
- Supabase is the system of record.
- Authentication and authorization are enforced.
- RLS policies are implemented and tested.
- Chirag can create, edit, preview, and publish writing.
- Images can be uploaded and reused.
- Drafts survive refreshes and device changes.
- Existing writing has been imported or documented as pending.
- Public pages display database content.
- Published changes appear without source-code edits.
- Mobile and desktop layouts work.
- Tests pass.
- TypeScript checks pass.
- Production build succeeds.
- Documentation is complete.
- No secrets are committed.
- No placeholder functionality is presented as complete.

For dependencies requiring external credentials, clearly separate implemented functionality from externally verified functionality.

### 27. Operating instructions for the agent

Work autonomously using the repository and provided references.

Inspect before editing.

Research libraries before implementing common functionality.

Use existing source materials rather than inventing content.

Create a plan and maintain a task checklist.

Make small, verifiable changes.

Run appropriate checks after each major phase.

Fix observed errors rather than leaving them for later.

If several valid approaches exist, select the simplest maintained approach that satisfies the requirements.

Do not stop to ask about minor choices that can be reasonably determined from the references and project goals.

Never claim a feature works solely because code has been written.

Test it.

Do not replace the existing design with a generic library template.

Do not build components directly inside pages when they belong in the design system.

Do not substitute a demonstration CMS for a real, persistent publishing system.

### 28. Final instruction

The finished product should feel like Chirag's existing portfolio has grown into a real publishing platform.

The visitor should experience a carefully designed writer's portfolio.

Chirag should experience a simple, dependable writing studio.

The developer should encounter a clear component architecture, documented design tokens, secure data access, and reusable systems.

**Preserve the design. Reuse proven tools. Build the system once, and build it properly.**

Begin by inspecting the repository, identifying the supplied references and existing writing assets, and creating the implementation plan before modifying application code.
