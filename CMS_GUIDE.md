# Writing studio guide

How the studio behaves, for whoever maintains it. Chirag's own illustrated guide is `docs/Chirag-Website-Guide.docx`, kept out of Git because it shows unapproved covers.

## Signing in

The operator creates the Supabase Auth user and grants the admin profile (see README). Sign in at `/admin/login`. The password can be changed in Settings while signed in. There is no emailed reset: if it is forgotten, the operator sets a new one with the SQL in README.

## Writing

`/admin/content/new` starts a piece. It is saved one second after a pause, with or without a title. An untitled piece is stored as “Untitled” and shown as empty. The web address follows the title until first publication; titles without Latin letters get a neutral `piece-xxxxxx` address. If two drafts share an address, the later one gets a short suffix.

- **Blocks:** type `/`, use **Add**, or the `+` beside a line. Drag the grip, or use the arrows in the toolbar, to move a block.
- **Pictures:** paste, drop, or add from the library. They are redrawn in the browser at up to 2400px, which fits the 4 MiB request limit, applies photo rotation and strips embedded location data. GIFs are uploaded as they are.
- **Import:** `.docx` (text, headings, emphasis, lists, tables, pictures, footnotes) and `.txt`. A leading Heading 1 or Title becomes the title. PDFs are declined with instructions.
- **Paste:** Google Docs, Word and web pages are cleaned first. Remote pictures are removed with a notice, because only library images can be saved.

## Publishing

**Publish** opens a check of the card, section, kind, tags, description and homepage choice. After that:

- Edits to a live piece are stored in `post_drafts` and stay private until **Publish changes**. **Discard unpublished edits** returns to the live version.
- **Take off the site** makes it a draft and keeps its date. **Archive** hides it from the site and from drafts.
- The date is a byline. A future date does not schedule anything.

## Safety

- **Earlier versions** lists up to 20 of the 50 stored versions. One is kept per ten minutes of drafting, plus every version that was live or changed status. Restoring changes the editor only; a live piece still needs **Publish changes**.
- If the piece changed in another tab, saving pauses and offers **Keep mine as a copy** or **Load the other version**.
- If saving fails, it retries when the connection returns or the window is focused, which also covers signing in again in another tab. The browser keeps a recovery copy; it is not a backup.
- Deleting a piece removes its versions too. Deleting an image is refused while any piece, or any unpublished edit, uses it.

## Homepage, images, tags and settings

- **Homepage** sets which published pieces appear in Work and Blog, and their order. The first three of each are shown. Featured pieces also come first in the archives; everything else is newest first.
- **Images** holds every upload, with descriptions (alt text) and captions.
- **Tags** can be created here or while writing. Renaming keeps the tag's address.
- **Settings** holds the introduction, passions, projects and invitation (homepage and About), the search title and description, and the password. Contact messages go to Formspree.

## Imported originals

All six source entries are draft/manual-review candidates. Extraction files exist; this is not a claim that they have reached a live database. Import never automatically publishes, features, assigns a cover or applies suggested tags. Compare the full PDF with the extracted draft before editing the format, especially two-column scripts and Devanagari text. Keep the author's words intact.

Confirm attribution, title, Work/Blog category, rights and cover treatment. The KK assignment appears in prototype Blog but has professional assignment provenance; Chirag must choose. Source questions and import outcomes belong in `CONTENT_MIGRATION.md` and the manifest. See README for operator-only import commands and credentials.
