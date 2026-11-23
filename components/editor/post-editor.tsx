'use client';
import { MediaImage } from '@/components/ui/media-image';
import { useState } from 'react';
import type { Post, Media, Tag } from '@/lib/content/types';
import { useAutosave } from '@/lib/editor/use-autosave';
import { wordCount, readingTime, slugify } from '@/lib/content/metrics';
import { Article } from '@/components/content/article';
import {
  Button,
  Container,
  Field,
  Input,
  Textarea,
  Select,
  ErrorState,
  Badge,
} from '@/components/ui/primitives';
import { Checkbox, Dialog } from '@/components/ui/overlays';
import { RichEditor } from './rich-editor';
import { MediaLibrary } from './media-library';
export function PostEditor({
  initial,
  media,
  tags,
}: {
  initial: Post;
  media: Media[];
  tags: Tag[];
}) {
  const {
    post,
    update,
    save,
    state,
    error,
    recovery,
    recoveryWarning,
    restore,
    discardRecovery,
    download,
  } = useAutosave(initial);
  const [preview, setPreview] = useState(false);
  const [cover, setCover] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [publish, setPublish] = useState(false);
  const [busy, setBusy] = useState(false);
  async function status(next: Post['status']) {
    setBusy(true);
    update({ status: next, ...(next === 'draft' ? { published_at: null } : {}) });
    const ok = await save();
    setBusy(false);
    if (ok) setPublish(false);
  }
  return (
    <>
      <Container reading className="py-8 pb-28">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Badge>{post.status}</Badge>
            <span role="status" aria-live="polite" className="text-sm text-secondary">
              {
                {
                  saved: 'Saved to server',
                  unsaved: 'Unsaved changes',
                  saving: 'Saving…',
                  error: 'Save failed',
                  conflict: 'Conflict — recovery required',
                }[state]
              }
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => setPreview(true)}>
              Preview
            </Button>
            <Button onClick={() => void save()} disabled={state === 'conflict'}>
              Save
            </Button>
            {post.status === 'published' ? (
              <Button variant="secondary" disabled={busy} onClick={() => void status('draft')}>
                Unpublish
              </Button>
            ) : (
              <Button
                variant="secondary"
                disabled={busy || state === 'conflict'}
                onClick={() => setPublish(true)}
              >
                Publish
              </Button>
            )}
          </div>
        </div>
        {post.status === 'published' && (
          <p className="mb-6 border-l-2 border-warning pl-4 text-sm text-secondary">
            This piece is live. Saved edits appear on the public website automatically. Unpublish to
            work privately.
          </p>
        )}
        {error && (
          <div className="mb-6">
            <ErrorState>{error}</ErrorState>
          </div>
        )}
        {state === 'conflict' && (
          <div className="mb-6 space-y-3">
            <p>
              Another session changed this piece. Download your local copy before reloading the
              server version.
            </p>
            <Button variant="secondary" onClick={download}>
              Download local copy
            </Button>
            <Button variant="ghost" onClick={() => window.location.reload()}>
              Reload server version
            </Button>
          </div>
        )}
        {recoveryWarning && (
          <p role="status" className="mb-4 text-sm text-warning">
            {recoveryWarning}
          </p>
        )}
        {recovery && (
          <div className="mb-8 space-y-3 border border-line p-4">
            <p>A newer browser recovery copy is available. The server copy is shown below.</p>
            <Button
              onClick={() => {
                restore();
                setResetKey((k) => k + 1);
              }}
            >
              Restore recovery
            </Button>
            <Button variant="ghost" onClick={discardRecovery}>
              Discard recovery
            </Button>
          </div>
        )}
        <div className="mb-7 flex flex-wrap items-center gap-3">
          <Field label="Category" htmlFor="post-category">
            <Select
              id="post-category"
              value={post.category}
              onChange={(e) => update({ category: e.target.value as Post['category'] })}
            >
              <option value="work">Work</option>
              <option value="blog">Blog</option>
            </Select>
          </Field>
          <p className="ml-auto text-sm tabular-nums text-secondary">
            {wordCount(post.body)} words · {readingTime(post.body)} min read
          </p>
        </div>
        <div className="mb-7 flex flex-wrap gap-3">
          {tags.length ? (
            tags.map((tag) => (
              <Checkbox
                id={`post-tag-${tag.id}`}
                key={tag.id}
                label={tag.name}
                checked={post.tags.some((t) => t.id === tag.id)}
                onCheckedChange={(checked) =>
                  update({
                    tags: checked ? [...post.tags, tag] : post.tags.filter((t) => t.id !== tag.id),
                  })
                }
              />
            ))
          ) : (
            <p className="text-sm text-muted">
              Create tags in the Tags section to organize this piece.
            </p>
          )}
        </div>
        <div className="mb-8 space-y-3">
          {post.cover_media_id && (
            <MediaImage
              mediaId={post.cover_media_id}
              width={
                post.cover_media?.width ||
                media.find((m) => m.id === post.cover_media_id)?.width ||
                1200
              }
              height={
                post.cover_media?.height ||
                media.find((m) => m.id === post.cover_media_id)?.height ||
                675
              }
              alt={
                post.cover_media?.alt || media.find((m) => m.id === post.cover_media_id)?.alt || ''
              }
              className="max-h-96 w-full object-cover"
            />
          )}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setCover(true)}>
              {post.cover_media_id ? 'Change cover' : 'Add cover image'}
            </Button>
            {post.cover_media_id && (
              <Button
                variant="ghost"
                onClick={() =>
                  update({ cover_media_id: null, cover_caption: '', cover_media: null })
                }
              >
                Remove cover
              </Button>
            )}
          </div>
          {post.cover_media_id && (
            <Input
              aria-label="Cover caption"
              className="border-0 bg-transparent text-center italic"
              placeholder="Cover caption (optional)"
              value={post.cover_caption}
              onChange={(e) => update({ cover_caption: e.target.value })}
            />
          )}
        </div>
        <label className="sr-only" htmlFor="post-title">
          Title
        </label>
        <Textarea
          id="post-title"
          className="mb-4 min-h-20 resize-none border-0 bg-transparent px-0 text-3xl font-bold leading-tight tracking-tight sm:text-4xl md:text-5xl"
          placeholder="Title"
          value={post.title}
          maxLength={300}
          onChange={(e) =>
            update({
              title: e.target.value,
              ...(!initial.id && (!post.slug || post.slug === slugify(post.title))
                ? { slug: slugify(e.target.value).slice(0, 180) }
                : {}),
            })
          }
        />
        <label className="sr-only" htmlFor="post-dek">
          Subtitle
        </label>
        <Textarea
          id="post-dek"
          className="mb-8 min-h-24 border-0 bg-transparent px-0 text-lg italic leading-relaxed sm:text-xl"
          placeholder="Tell your story or enter a subtitle…"
          value={post.dek}
          maxLength={2000}
          onChange={(e) => update({ dek: e.target.value })}
        />
        <RichEditor
          document={post.body}
          onChange={(body) => update({ body })}
          media={media}
          resetKey={resetKey}
        />
        <details className="mt-12 border-t border-line pt-6">
          <summary className="cursor-pointer text-lg font-semibold">Publishing details</summary>
          <div className="mt-6 space-y-6">
            <Field
              label="Subtype / format"
              htmlFor="post-subtype"
              hint="For example: Reel Script, Personal Essay, Short Fiction."
            >
              <Input
                id="post-subtype"
                value={post.subtype}
                maxLength={100}
                onChange={(e) => update({ subtype: e.target.value })}
              />
            </Field>
            <Field
              label="Publication date"
              htmlFor="post-date"
              hint="Leave blank to set automatically. This date changes the byline; publishing happens immediately."
            >
              <Input
                id="post-date"
                type="datetime-local"
                value={
                  post.published_at
                    ? new Date(
                        new Date(post.published_at).getTime() -
                          new Date(post.published_at).getTimezoneOffset() * 60000,
                      )
                        .toISOString()
                        .slice(0, 16)
                    : ''
                }
                onChange={(e) =>
                  update({
                    published_at: e.target.value ? new Date(e.target.value).toISOString() : null,
                  })
                }
              />
            </Field>
            <Field
              label="URL slug"
              htmlFor="post-slug"
              hint={`/${post.category}/${post.slug || 'your-piece'}`}
            >
              <Input
                id="post-slug"
                value={post.slug}
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                maxLength={180}
                onChange={(e) => update({ slug: e.target.value })}
              />
            </Field>
            <Field label="Excerpt" htmlFor="post-excerpt">
              <Textarea
                id="post-excerpt"
                value={post.excerpt}
                maxLength={2000}
                onChange={(e) => update({ excerpt: e.target.value })}
              />
            </Field>
            <Field label="SEO title" htmlFor="seo-title">
              <Input
                id="seo-title"
                value={post.seo_title}
                maxLength={300}
                onChange={(e) => update({ seo_title: e.target.value })}
              />
            </Field>
            <Field label="SEO description" htmlFor="seo-description">
              <Textarea
                id="seo-description"
                value={post.seo_description}
                maxLength={500}
                onChange={(e) => update({ seo_description: e.target.value })}
              />
            </Field>
            <Checkbox
              id="post-featured"
              label="Feature on homepage"
              checked={post.featured}
              onCheckedChange={(featured) => update({ featured })}
            />
            <Field label="Display order" htmlFor="post-order" hint="Lower numbers appear first.">
              <Input
                id="post-order"
                type="number"
                min={-100000}
                max={100000}
                value={post.sort_order}
                onChange={(e) => update({ sort_order: Number(e.target.value) })}
              />
            </Field>
            <Button
              variant="secondary"
              disabled={busy || state === 'conflict'}
              onClick={() => void status('archived')}
            >
              Archive piece
            </Button>
          </div>
        </details>
      </Container>
      <Dialog
        title="Live article preview · unsaved changes included"
        open={preview}
        onOpenChange={setPreview}
      >
        <Article post={post} preview />
      </Dialog>
      <Dialog title="Choose cover image" open={cover} onOpenChange={setCover}>
        <MediaLibrary
          initialMedia={media}
          onChoose={(m) => {
            update({ cover_media_id: m.id, cover_caption: m.caption, cover_media: m });
            setCover(false);
          }}
        />
      </Dialog>
      <Dialog size="compact" title="Publish this piece?" open={publish} onOpenChange={setPublish}>
        <p className="mb-6">
          Save and publish “{post.title || 'Untitled'}” to{' '}
          {post.category === 'work' ? 'Work' : 'Blog'}? The latest content will become public.
        </p>
        {error && <ErrorState>{error}</ErrorState>}
        <Button
          disabled={busy || !post.title.trim() || !post.slug.trim()}
          onClick={() => void status('published')}
        >
          {busy ? 'Publishing…' : 'Publish now'}
        </Button>
      </Dialog>
    </>
  );
}
