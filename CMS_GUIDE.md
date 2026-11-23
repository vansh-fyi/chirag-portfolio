# Writing studio guide

The studio is implemented in source. Login, overview, writing list, media library and rich editor modules exist, along with public archive/article routes and a shared article renderer. New/edit routes now compose `PostEditor`; unsaved preview uses a shared-renderer dialog and `/admin/content/[id]/preview` displays the saved admin-only post. Tags/settings routes now compose their management controls. The workflows below distinguish current code from journeys that need verification. **Live Supabase integration is pending.**

## Signing in

Ask the project operator to create your Supabase Auth user and grant the administrator profile using the README onboarding steps. Visit `/admin/login` and enter that account's email and password. A normal Supabase account cannot administer the site. There is no established self-service signup/password-reset screen; the operator must handle account recovery through Supabase.

The studio header links to Overview, Writing, Media, Tags and Settings. These screens are implemented in source; their live backend journeys still need verification. Sign out through the header when finished on a shared computer.

## Managing writing

`/admin/content` lists the posts provided by the backend. Search matches titles and tags; filters separate Work/Blog and draft/published/archived. Work means professional/commissioned writing; Blog means personal writing. They share one editing model.

“New piece” targets `/admin/content/new`; selecting a title targets `/admin/content/[id]/edit`. Hosted Supabase journeys still need verification. Duplicate creates a new draft, clears publication date and featured selection, and adds a unique copy slug. Delete asks for confirmation and permanently removes the post; its stored revisions also cascade away. Make a backup before deletion if you may want the piece again.

## Drafts, saving and recovery

The autosave hook in `lib/editor/use-autosave.ts` is integrated into `PostEditor`. Its hosted backend behavior remains to be tested; local protocol tests cover save races, conflicts and recovery. It waits one second after an edit, needs a title and slug, then saves to Supabase. Its states are saved, unsaved, saving, error and conflict. Browser recovery supplements server saves and is not a backup.

Writing and saving:

1. Choose Work or Blog and start with draft status. Add title, URL slug, dek/excerpt, body, tags and approved media.
2. Wait for server save confirmation before leaving. On a network/save error, keep the tab open, retry Save and download the recovery JSON if offered.
3. If the document changed in another tab, automatic saves stop with a conflict. Download the current buffer before reloading; compare with the server copy and reapply the intended changes. Do not overwrite blindly.
4. If a newer local recovery buffer is offered after refresh, inspect and restore or discard it deliberately. Recovery is specific to this browser and can be unavailable when storage is blocked or full.

Explicit Save waits for the latest queued edits. After the first save, the editor URL and recovery buffer use the returned document UUID, so later unsaved work can be offered after refreshing the edit route. Server-generated publication dates are retained without replacing newer local edits.

The hook's JSON download preserves the current post object; an automatic JSON re-import/revision restore interface is not established. Keep that file for manual recovery with the operator.

**Editing published writing:** the database currently stores one body per post. Saving a post whose status is published changes the public row, including through autosave. There is no established independent draft revision of an already-published article. Set it to draft and save if you intend to remove it from public view while editing, understanding that this unpublishes the piece.

## Preview and publication

The rich editor module includes paragraph/heading styles, emphasis, lists, links, undo/redo, selection formatting, block insertion, drag/move controls, image selection, script cues, callouts and footnote/endnote controls. The editing screen composes title/dek, cover/caption, category, existing tags, metrics, Save and preview controls. Publishing details contains subtype/format, publication date, URL slug, excerpt, SEO fields, homepage feature/order and Archive. Editor, validation and renderer contracts still need end-to-end verification.

Preview opens the shared `Article` renderer in a dialog and includes unsaved edits. The separate protected `/admin/content/[id]/preview` route loads the saved copy, so save first when using that URL. Both belong to the admin studio; neither requires publication. This complete journey has not been verified against live Supabase.

Draft and archived posts are excluded from public post queries. Publishing requires a publication date; leave it blank to let the save RPC fill it. The date control uses local time and stores an ISO timestamp; the public byline formats it in UTC. **Publish acts immediately, even if you enter a future date; this is not scheduling.** Subtype/format appears beside Work or Blog and can filter public archives. Homepage selections also require `featured=true`; lower `sort_order` appears first, then newer publication date. Each homepage category shows at most three featured pieces. After publishing or unpublishing, inspect the public URL in a signed-out browser and check image visibility. Published saves and unpublish/archive transitions revalidate public routes without refreshing the CMS document. Private draft autosaves do not refresh the CMS layout. Actual hosted visibility still needs testing.

## Images

The implemented Media screen is `/admin/media`. Upload single-frame PNG, JPEG, GIF or WebP up to 4 MiB. Images are decoded server-side and must be at most 20,000px per side and within a 40-million-pixel decode limit; corrupt files, mismatched MIME types and animated/multi-frame files are rejected. The upload records image dimensions and uploader identity. Use the file picker or the upload drop area. Add useful alternative text and a caption; metadata can be edited later. Search uses filename or alt text. When embedded as a chooser, “Use image” returns an existing image instead of requiring another upload.

Media is stored privately. Signed-in administrators can view draft assets; public delivery is permitted only for images referenced by published writing. Do not copy temporary authenticated links into an article; use the library's media references. Covers use library alternative text and dimensions, while inline images can carry their own alt text/caption. Private media bypasses the image optimization cache so access is checked on every request.

Deleting asks for confirmation. The database blocks deletion when **any post references the image**, including a draft or archived post, even though the current confirmation text mentions published writing. Remove or replace references first. If the record is deleted but object cleanup fails, ask the operator to remove the orphaned private object; do not keep retrying uploads to work around it.

## Imported originals

All six source entries are draft/manual-review candidates. Extraction files exist; this is not a claim that they have reached a live database. Import never automatically publishes, features, assigns a cover or applies suggested tags. Compare the full PDF with the extracted draft before editing the format, especially two-column scripts and Devanagari text. Keep the author's words intact.

Confirm attribution, title, Work/Blog category, rights and cover treatment. The KK assignment appears in prototype Blog but has professional assignment provenance; Chirag must choose. Source questions and import outcomes belong in `CONTENT_MIGRATION.md` and the manifest. See README for operator-only import commands and credentials.

## Tags and settings

At `/admin/tags`, create a tag with a name and slug, edit an existing tag, or confirm its deletion. Deleting a tag removes its associations and keeps the writing. Select existing tags with the editor's tag controls.

At `/admin/settings`, edit the public site title, description and contact email. Featured selections and display order belong to each piece's Publishing details. Settings are public data: do not enter credentials or private notes. Site metadata and contact email are saved separately; if the second write fails, the screen reports the partial save so you can retry.

## Before relying on the studio

The operator must verify login restrictions, draft isolation, autosave/refresh/conflicts, upload/reuse/deletion, secure preview, publish/unpublish and separate Work/Blog URLs against a configured project. Local test/typecheck/lint/build results are tracked by the release owner in [docs/VERIFICATION.md](docs/VERIFICATION.md); mocked editor and local database policy tests do not prove hosted integration. See that record for browser and visual results. No deployment or hosted integration is claimed by this guide. Use README's backup procedure; neither browser recovery nor revision rows replaces database and media backups.
