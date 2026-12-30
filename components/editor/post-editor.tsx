'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Editor } from '@tiptap/react';
import { ArrowLeft, Ellipsis, FileUp, ImagePlus } from 'lucide-react';
import { toast } from 'sonner';
import { discardPostDraft, savePost } from '@/app/admin/actions';
import type { Post, Media, Revision, Tag } from '@/lib/content/types';
import { saveInput, useAutosave, type SaveState } from '@/lib/editor/use-autosave';
import { IMPORT_TYPES, importDocument } from '@/lib/editor/import-document';
import {
  isAutomaticSlug,
  plainText,
  readingTime,
  slugForTitle,
  wordCount,
} from '@/lib/content/metrics';
import { MediaImage } from '@/components/ui/media-image';
import { Article } from '@/components/content/article';
import { Button, ButtonLink, ErrorState, Input, Select } from '@/components/ui/primitives';
import { AutoTextarea } from '@/components/ui/auto-textarea';
import { Dialog, Dropdown } from '@/components/ui/overlays';
import { MediaLibrary } from './media-library';
import { PieceDetails } from './piece-details';
import { RichEditor } from './rich-editor';
import { VersionHistory } from './version-history';

type Panel = 'preview' | 'cover' | 'details' | 'publish' | 'history' | 'discard' | null;
function statusText(post: Post, state: SaveState) {
  if (state === 'saving') return 'Saving…';
  if (state === 'error') return 'Not saved';
  if (state === 'conflict') return 'Changed elsewhere';
  if (!post.id) return 'New draft';
  if (state === 'unsaved') return 'Saving soon…';
  if (post.status === 'published') return post.pending_edits ? 'Edits saved, not live yet' : 'Live';
  return post.status === 'archived' ? 'Archived · Saved' : 'Draft · Saved';
}
export function PostEditor({
  initial,
  media,
  tags,
}: {
  initial: Post;
  media: Media[];
  tags: Tag[];
}) {
  const router = useRouter();
  const { post, update, save, state, error, recovery, recoveryWarning, restore, discardRecovery } =
    useAutosave(initial);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [library, setLibrary] = useState(media);
  const [knownTags, setKnownTags] = useState(tags);
  const [panel, setPanel] = useState<Panel>(null);
  const [coverReturn, setCoverReturn] = useState<Panel>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const live = post.status === 'published';
  const blank = !plainText(post.body).trim() && post.body.content.length <= 1;
  const url = `/${post.category}/${post.slug}`;

  // Going Back to a piece that began as a new page restores the blank page. Load the real one.
  useEffect(() => {
    if (!initial.id && /\/content\/[0-9a-f-]{36}\/edit$/.test(window.location.pathname))
      window.location.reload();
  }, [initial.id]);
  useEffect(() => {
    const keys = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void save();
      }
    };
    window.addEventListener('keydown', keys);
    return () => window.removeEventListener('keydown', keys);
  }, [save]);

  const setBody = useCallback((body: Post['body']) => update({ body }), [update]);
  const replaceBody = (body: Post['body']) =>
    editor?.commands.setContent(body, { emitUpdate: false });
  async function changeStatus(next: Post['status'], done: string) {
    const previous = post.status;
    setBusy(true);
    if (next !== previous) update({ status: next });
    const ok = await save(true, true);
    setBusy(false);
    if (!ok) {
      if (next !== previous) update({ status: previous });
      return;
    }
    setPanel(null);
    toast.success(
      done,
      next === 'published'
        ? { action: { label: 'View', onClick: () => window.open(url, '_blank') } }
        : undefined,
    );
  }
  async function importFile(chosen: File) {
    if (!editor) return;
    const id = toast.loading(`Reading “${chosen.name}”…`);
    try {
      const result = await importDocument(chosen);
      if (result.media.length) setLibrary((old) => [...result.media, ...old]);
      if (blank) {
        editor.commands.setContent(result.html || '<p></p>', { emitUpdate: true });
        if (!post.title.trim()) setTitle(result.title.slice(0, 300));
      } else editor.chain().focus().insertContent(result.html).run();
      toast.success('Document added. Read it through before you publish.', {
        id,
        description: result.droppedImages
          ? 'Some pictures could not be brought in. Add them by hand.'
          : undefined,
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'That file could not be read.', {
        id,
        duration: 10000,
      });
    }
  }
  function setTitle(title: string) {
    update({
      title,
      // The link follows the title until the piece is first published.
      ...(!post.published_at && isAutomaticSlug(post.slug, post.title) && title.trim()
        ? { slug: slugForTitle(title) }
        : {}),
    });
  }
  function restoreVersion(snapshot: Revision['snapshot']) {
    const cover = library.find((m) => m.id === snapshot.cover_media_id);
    update({
      title: snapshot.title,
      dek: snapshot.dek,
      excerpt: snapshot.excerpt,
      body: snapshot.body,
      subtype: snapshot.subtype,
      cover_media_id: cover ? cover.id : null,
      cover_media: cover || null,
      cover_caption: cover ? snapshot.cover_caption : '',
    });
    replaceBody(snapshot.body);
    setPanel(null);
    toast.success(
      live ? 'Version restored. Publish your changes to make it live.' : 'Version restored.',
    );
  }
  async function saveCopy() {
    setBusy(true);
    const { id, expected_updated_at, ...fields } = saveInput(post);
    void id;
    void expected_updated_at;
    const result = await savePost({
      ...fields,
      title: `${fields.title.slice(0, 280)} (my copy)`,
      slug: `${fields.slug.slice(0, 160)}-copy-${crypto.randomUUID().slice(0, 6)}`,
      status: 'draft',
      featured: false,
      published_at: null,
    }).catch(() => ({ post: undefined, error: 'Could not reach the server. Try again.' }));
    setBusy(false);
    if (!result.post) return void toast.error(result.error);
    discardRecovery();
    router.push(`/admin/content/${result.post.id}/edit`);
  }
  const chooseCover = (from: Panel) => {
    setCoverReturn(from);
    setPanel('cover');
  };
  const cover = library.find((m) => m.id === post.cover_media_id) || post.cover_media;
  const canPublish = !busy && state !== 'conflict';
  const askToPublish = () => {
    if (!post.title.trim()) {
      toast.error('Give your piece a title before publishing.');
      document.getElementById('post-title')?.focus();
    } else setPanel('publish');
  };
  return (
    <>
      <header className="sticky top-0 z-40 h-studio-header border-b border-line/50 bg-canvas">
        <div className="mx-auto flex h-full max-w-studio items-center gap-1 px-3 sm:gap-2 sm:px-6">
          <ButtonLink
            href="/admin/content"
            variant="ghost"
            className="px-3"
            aria-label="Back to your writing"
          >
            <ArrowLeft size={18} />
            <span className="max-sm:hidden">Writing</span>
          </ButtonLink>
          <p
            role="status"
            aria-live="polite"
            className={`mr-auto truncate text-sm ${state === 'error' || state === 'conflict' ? 'text-error' : 'text-secondary'}`}
          >
            {statusText(post, state)}
          </p>
          <Button variant="ghost" className="max-sm:hidden" onClick={() => setPanel('details')}>
            Details
          </Button>
          <Button variant="secondary" className="max-sm:hidden" onClick={() => setPanel('preview')}>
            Preview
          </Button>
          {live ? (
            <Button
              disabled={!canPublish || (!post.pending_edits && state === 'saved')}
              onClick={() => void changeStatus('published', 'Your changes are live.')}
            >
              {busy ? 'Publishing…' : 'Publish changes'}
            </Button>
          ) : (
            <Button disabled={!canPublish} onClick={askToPublish}>
              Publish
            </Button>
          )}
          <Dropdown
            trigger={
              <Button variant="ghost" className="px-3" aria-label="More actions">
                <Ellipsis size={18} />
              </Button>
            }
            items={[
              { label: 'Preview', onSelect: () => setPanel('preview') },
              { label: 'Details', onSelect: () => setPanel('details') },
              live && {
                label: 'View on your site',
                onSelect: () => window.open(url, '_blank'),
              },
              {
                label: 'Import a document',
                disabled: !editor,
                onSelect: () => file.current?.click(),
              },
              {
                label: 'Earlier versions',
                disabled: !post.id,
                onSelect: () => setPanel('history'),
              },
              live &&
                post.pending_edits === true && {
                  label: 'Discard unpublished edits',
                  danger: true,
                  onSelect: () => setPanel('discard'),
                },
              live && {
                label: 'Take off the site',
                disabled: !canPublish,
                onSelect: () => void changeStatus('draft', 'Now a private draft.'),
              },
              post.status === 'archived'
                ? {
                    label: 'Move back to drafts',
                    disabled: !canPublish,
                    onSelect: () => void changeStatus('draft', 'Moved back to drafts.'),
                  }
                : {
                    label: 'Archive',
                    disabled: !canPublish || !post.id,
                    onSelect: () => void changeStatus('archived', 'Archived.'),
                  },
            ]}
          />
        </div>
      </header>
      <main id="main">
        <h1 className="sr-only">{post.title ? `Editing “${post.title}”` : 'New piece'}</h1>
        <RichEditor
          document={post.body}
          onChange={setBody}
          onReady={setEditor}
          library={library}
          onLibraryChange={setLibrary}
          toolbar={
            <>
              <Select
                aria-label="Section"
                className="min-h-9 bg-canvas/70 py-1 text-sm max-sm:min-h-11"
                value={post.category}
                onChange={(e) => update({ category: e.target.value as Post['category'] })}
              >
                <option value="work">Work</option>
                <option value="blog">Blog</option>
              </Select>
              <span className="text-sm whitespace-nowrap text-secondary tabular-nums">
                {wordCount(post.body).toLocaleString('en')} words · {readingTime(post.body)} min
              </span>
            </>
          }
        >
          <div className="space-y-4 empty:hidden [&:not(:empty)]:mb-8">
            {error && state !== 'conflict' && (
              <ErrorState>
                <p>{error}</p>
                <Button variant="secondary" className="mt-3" onClick={() => void save()}>
                  Try saving again
                </Button>
              </ErrorState>
            )}
            {state === 'conflict' && (
              <div role="alert" className="space-y-3 rounded-lg border border-warning/50 p-4">
                <p>
                  This piece was changed in another tab or device, so saving is paused here. Nothing
                  is lost: keep what you see as a separate draft, or load the other version.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button disabled={busy} onClick={() => void saveCopy()}>
                    Keep mine as a copy
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      discardRecovery();
                      window.location.reload();
                    }}
                  >
                    Load the other version
                  </Button>
                </div>
              </div>
            )}
            {recoveryWarning && (
              <p role="status" className="text-sm text-warning">
                {recoveryWarning}
              </p>
            )}
            {recovery && (
              <div className="space-y-3 rounded-lg border border-line-strong/50 p-4">
                <p>
                  This browser has newer words that were never saved. What you see below is the last
                  saved version.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => {
                      replaceBody(recovery.body);
                      restore();
                    }}
                  >
                    Bring them back
                  </Button>
                  <Button variant="ghost" onClick={discardRecovery}>
                    Ignore them
                  </Button>
                </div>
              </div>
            )}
          </div>
          {post.cover_media_id ? (
            <figure className="group relative mb-8">
              <MediaImage
                mediaId={post.cover_media_id}
                width={cover?.width || 1200}
                height={cover?.height || 675}
                alt={cover?.alt || ''}
                className="max-h-96 w-full object-cover"
              />
              <div className="absolute top-3 right-3 flex gap-2 transition-opacity focus-within:opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100">
                <Button onClick={() => chooseCover(null)}>Change cover</Button>
                <Button
                  onClick={() =>
                    update({ cover_media_id: null, cover_caption: '', cover_media: null })
                  }
                >
                  Remove
                </Button>
              </div>
              <Input
                aria-label="Cover caption"
                className="border-transparent bg-transparent text-center text-sm italic"
                placeholder="Write a caption (optional)"
                value={post.cover_caption}
                maxLength={2000}
                onChange={(e) => update({ cover_caption: e.target.value })}
              />
            </figure>
          ) : (
            <div className="mb-4 -ml-4 flex flex-wrap">
              <Button variant="ghost" className="px-4" onClick={() => chooseCover(null)}>
                <ImagePlus size={17} />
                Add a cover
              </Button>
              {blank && (
                <Button variant="ghost" className="px-4" onClick={() => file.current?.click()}>
                  <FileUp size={17} />
                  Import a Word document
                </Button>
              )}
            </div>
          )}
          <AutoTextarea
            id="post-title"
            aria-label="Title"
            rows={1}
            className="mb-4 min-h-0 border-0 bg-transparent p-0 text-3xl leading-tight font-bold tracking-tight focus-visible:outline-none sm:text-4xl md:text-5xl md:leading-tight"
            placeholder="Title"
            value={post.title}
            maxLength={300}
            onChange={(e) => setTitle(e.target.value.replace(/\n/g, ' '))}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
              e.preventDefault();
              document.getElementById('post-dek')?.focus();
            }}
          />
          <AutoTextarea
            id="post-dek"
            aria-label="Subtitle"
            rows={1}
            className="mb-8 min-h-0 border-0 bg-transparent p-0 text-lg leading-relaxed text-secondary italic focus-visible:outline-none sm:text-xl"
            placeholder="Add a subtitle"
            value={post.dek}
            maxLength={2000}
            onChange={(e) => update({ dek: e.target.value })}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return;
              e.preventDefault();
              editor?.commands.focus('start');
            }}
          />
        </RichEditor>
        <input
          ref={file}
          disabled={!editor}
          type="file"
          accept={`${IMPORT_TYPES},.pdf,.doc`}
          className="sr-only"
          tabIndex={-1}
          aria-label="Import a document"
          onChange={(e) => {
            const chosen = e.target.files?.[0];
            e.target.value = '';
            if (chosen) void importFile(chosen);
          }}
        />
      </main>
      <Dialog
        title="Preview"
        open={panel === 'preview'}
        onOpenChange={(open) => !open && setPanel(null)}
      >
        <div className="mx-auto max-w-reading">
          <Article post={{ ...post, cover_media: cover }} preview />
        </div>
      </Dialog>
      <Dialog
        title="Choose a cover"
        open={panel === 'cover'}
        onOpenChange={(open) => !open && setPanel(coverReturn)}
      >
        <MediaLibrary
          items={library}
          onItemsChange={setLibrary}
          onChoose={(m) => {
            update({ cover_media_id: m.id, cover_caption: m.caption, cover_media: m });
            setPanel(coverReturn);
          }}
        />
      </Dialog>
      <Dialog
        title={panel === 'publish' ? 'Ready to publish?' : 'Details'}
        open={panel === 'publish' || panel === 'details'}
        onOpenChange={(open) => !open && setPanel(null)}
        footer={
          panel === 'publish' ? (
            <Button
              disabled={busy || !post.slug}
              onClick={() =>
                void changeStatus(
                  'published',
                  `Published to your ${post.category === 'work' ? 'Work' : 'Blog'}.`,
                )
              }
            >
              {busy ? 'Publishing…' : 'Publish now'}
            </Button>
          ) : (
            <Button onClick={() => setPanel(null)}>Done</Button>
          )
        }
      >
        {error && (
          <div className="mb-6">
            <ErrorState>{error}</ErrorState>
          </div>
        )}
        <PieceDetails
          post={post}
          library={library}
          tags={knownTags}
          update={update}
          onCreateTag={(tag) => setKnownTags((old) => [...old, tag])}
          onChooseCover={() => chooseCover(panel)}
        />
      </Dialog>
      <Dialog
        title="Earlier versions"
        open={panel === 'history'}
        onOpenChange={(open) => !open && setPanel(null)}
      >
        <VersionHistory post={post} onRestore={restoreVersion} />
      </Dialog>
      <Dialog
        size="compact"
        title="Discard your edits?"
        open={panel === 'discard'}
        onOpenChange={(open) => !open && setPanel(null)}
      >
        <p className="mb-6">
          Your unpublished edits will be deleted, and this page will go back to the version readers
          see now.
        </p>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => setPanel(null)}>
            Keep my edits
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const ok = await save();
              const result = ok
                ? await discardPostDraft(post.id).catch(() => ({
                    error: 'Could not reach the server.',
                  }))
                : { error: 'Your edits could not be discarded. Try again.' };
              if (result.error) {
                toast.error(result.error);
                setBusy(false);
              } else window.location.reload();
            }}
          >
            Discard edits
          </Button>
        </div>
      </Dialog>
    </>
  );
}
