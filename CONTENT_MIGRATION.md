# Content migration

Audited 2026-11-23. The private source bundle contains six PDFs (28 physical pages) and six adjacent PNGs in `work/`. The originals are retained. All six entries were initially imported as drafts. A read of hosted Supabase confirmed that ORS Discovery, the KK assignment, The Toughest Choice, and Dadi Saves the Slum are now published and featured in their existing categories. Metal Straws and the Zain Anwar monologue remain drafts. Covers are unassigned.

The public repository includes the importer and its instructions. Local paths `work/` and `content-migration/` belong to the private source bundle.

## Inventory and decisions

The private source bundle’s `content-migration/manifest.json` is authoritative for exact relative PDF/PNG paths, source SHA-256, exact folder-derived provisional titles, category ambiguity, proposed tags/covers, page hashes, extraction paths, blank pages, visual asset observations and review requirements. No titles, excerpts or article bodies are borrowed from HTML sample prose.

| ID | Exact folder-derived provisional title | Pages | Suggested category | Required review |
| --- | --- | --- | --- | --- |
| metal-straws | A 30 second script of a reel about metal straws for a brand | 2 | Work | PDF author metadata says Rakesh Mohan; attribution, brand, rights, optional joke and claims |
| ors-discovery | A script for a reel based on how ORS was discovered | 2 | Work | Parallel Script/Screenplay columns, colors/underlines, references and claims |
| kk-assignment | An old assignment of KK creates writer position | 2 | Work, disputed | Assignment provenance conflicts with prototype Blog placement; parallel columns, female first-person voice, color cues |
| dadi-saves-the-slum | Dadi saves the slum | 14 | Blog, provisional | Title conflicts with demolition ending; Hindi notice placeholders/chatbot question; glyph fidelity; commissioned versus personal fiction |
| zain-anwar-monologue | Monologue script for a Zain Anwar Assignment_ [Crime Story Youtuber] | 1 | Work | Intro only; completeness, named-person allegations, attribution and rights |
| the-toughest-choice | The Toughest Choice (Fiction) | 7 | Blog, provisional | Confirm category/title; inconsistent names and original dialogue retained |

Dadi pages 12-14 and Toughest Choice page 7 are blank. They are retained, not discarded. Every PNG is only a proposed cover candidate, never automatically assigned. The KK and crime thumbnails contain unrelated footer copy; Dadi thumbnail promises a rescue absent from the ending. Full original image bytes, dimensions and hashes are retained; no derived thumbnails replace them. Alt text, captions and rights remain unconfirmed.

## Extraction

Prerequisites: Python 3.9+ and installed Poppler `pdftotext` / `pdfinfo`. No pip dependencies or new PDF parser packages are needed. Run from any working directory:

```sh
python3 scripts/extract_content.py
python3 scripts/import_content.py
python3 -m unittest discover -s scripts -p 'test_content_migration.py' -v
```

The existing npm commands are supported by small TypeScript CLI wrappers: `npm run content:extract` and `npm run content:import`. Extra import flags pass through with `--`.

For each PDF, `content-migration/extracted/<id>/` contains:

- `layout.txt`: exact UTF-8 stdout of `pdftotext -layout -enc UTF-8`, with form-feed physical page separators, blank lines, indentation, punctuation and spelling unchanged.
- `layout.xhtml`: Poppler `-bbox-layout` word/line/block coordinates for independent column/layout review. This is evidence, never trusted application HTML.
- `pdfinfo.txt`: original PDF metadata and page count.
- `body.json`: standard Tiptap `doc` with **one `codeBlock` per physical page**, in order, including empty pages. Node text is verbatim layout text; joining node text with `\f` plus the final `\f` reproduces `layout.txt` exactly.

This intentionally conservative representation preserves the extraction without guessing speaker labels, table cells or cue semantics. It is an editable archival draft, **not finished semantic formatting**. Fonts, color and underline are not recoverable from layout text; originals remain the visual authority. Two-column text remains spatially aligned rather than falsely treated as a single narrative. Page identity is recorded both by node boundaries and manifest page hashes. Semantic editing may merge/reflow nodes; retain extraction evidence for comparison. Devanagari in Dadi needs manual comparison/correction approved by the author; exact extraction round-trip is not proof of perfect PDF glyph decoding.

Extraction fails on unexpected page counts, missing/new PDFs or wholly unextractable documents. It does not perform speculative OCR. Reruns regenerate derived evidence, update checksums and retain manual manifest notes; they never edit `work/` or existing database posts.

## Supabase contract and importing

Coordinated against `lib/content/types.ts` and `supabase/migrations/202611230001_backend.sql`. Posts use `id`, required `category`, `status`, `slug`, `title`, JSONB `body`, `cover_media_id`, `published_at`, `featured`; optional editorial fields use schema defaults. There is no required author/created_by field. Media uses `id`, unique `storage_path`, `filename`, `mime_type`, `size`, `alt`, `caption`. The bucket is private **`writing-media`**, with a 10 MiB image limit. No new schema or app edits are part of this migration work.

The importer uses the [Supabase PostgREST API](https://supabase.com/docs/guides/api). Only the standalone Python CLI reads `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from its process environment. Never use a `NEXT_PUBLIC_` service secret, browser import, source literal or committed env file. Supabase documents these privileged keys for [server-only use](https://supabase.com/docs/guides/api/api-keys). The CLI does not load or print env files, print keys or follow redirects with credentials. HTTPS is required except localhost development.

1. Apply the backend-owned migrations and configure a real project first. Supply privileged environment variables through your shell/secret manager. Do not paste keys into commands or commit them.
2. Run `python3 scripts/import_content.py` to validate all six sources/extractions and inspect the dry-run plan. Dry run needs no credentials and makes no network calls.
3. Run `python3 scripts/import_content.py --apply` to create draft posts only. Optional `--upload-media` uploads the **full original PNG bytes**, privately, and inserts media records without selecting any cover or embedding them in posts. PDF originals remain local because the image bucket does not allow PDFs.
4. Review append-only `content-migration/import-log.jsonl` receipts and compare CMS drafts against all original pages. Resolve every manifest review item, restore semantic cues/styles, confirm categories/rights and choose covers in the CMS before any separate publication action.

Stable UUIDv5 IDs derive from source paths for posts and SHA-256 for media. Upload paths are content-addressed `imports/<sha256>.png`. Existing post IDs are skipped even if edited, published or archived; reruns never overwrite, unpublish or duplicate them. Slug collisions stop for manual review. Database unique constraints stop concurrent conflicting inserts. Storage uploads use `x-upsert: false`; an interrupted upload can be recovered on rerun only when downloaded existing bytes match the source hash. Never delete remote content or originals to repair an import automatically. A failure can leave an unassigned private object or completed draft; fix the cause and rerun. There is no cross-storage/database transaction. Tags stay proposals, and no publication action exists in this CLI.

The schema has no dedicated review-status column: `manual-review` is tracked in the manifest and import receipts, while the DB enforces draft status on inserted records. Author review is a required workflow, not a claim that a database publication lock exists.

## Verification and remaining work

- Actual extraction: six PDFs, 28 pages, four blank pages; all page counts match `pdfinfo` and all Tiptap-to-layout text round trips are exact.
- Visual audit: rendered all 28 pages with `pdftoppm`; inspected page contact sheets, individual first pages and all six adjacent PNGs. This identifies structure and obvious discrepancies; full author proofing remains required, especially Hindi glyphs and color-coded cues.
- Offline tests cover real-source integrity, page/blank-page/Unicode round trips, stable plans, draft policy, collision refusal, and reruns preserving later edits/publication. The default import dry run succeeds.
- The private import log records draft inserts and image uploads. Hosted public queries confirmed visibility of the four published pieces. The published bodies still contain the original PDF layout-preservation blocks. Review the two-column ORS source, including its color and underline cues, before restructuring those pages in the editor.
