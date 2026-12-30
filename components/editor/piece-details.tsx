'use client';
import type { Media, Post, Tag } from '@/lib/content/types';
import { ContentCard } from '@/components/portfolio/cards';
import { AutoTextarea } from '@/components/ui/auto-textarea';
import { Checkbox } from '@/components/ui/overlays';
import { Button, Field, Input, Select } from '@/components/ui/primitives';
import { TagInput } from './tag-input';

function localDateTime(iso: string) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
/** Everything about a piece except its words, beside the card readers will see. */
export function PieceDetails({
  post,
  library,
  tags,
  update,
  onCreateTag,
  onChooseCover,
}: {
  post: Post;
  library: Media[];
  tags: Tag[];
  update: (patch: Partial<Post>) => void;
  onCreateTag: (tag: Tag) => void;
  onChooseCover: () => void;
}) {
  const cover = library.find((m) => m.id === post.cover_media_id) || post.cover_media;
  return (
    <div className="grid gap-8 md:grid-cols-[14rem_1fr]">
      <div>
        <p className="mb-3 text-sm text-muted">How it appears on your site</p>
        <div inert className="max-w-56">
          <ContentCard post={{ ...post, title: post.title || 'Untitled', cover_media: cover }} />
        </div>
        <Button variant="secondary" className="mt-4" onClick={onChooseCover}>
          {post.cover_media_id ? 'Change cover' : 'Add a cover'}
        </Button>
      </div>
      <div className="space-y-6">
        <div className="grid gap-6 sm:grid-cols-2">
          <Field label="Section" htmlFor="post-category">
            <Select
              id="post-category"
              className="w-full"
              value={post.category}
              onChange={(e) => update({ category: e.target.value as Post['category'] })}
            >
              <option value="work">Work (professional)</option>
              <option value="blog">Blog (personal)</option>
            </Select>
          </Field>
          <Field label="Kind of writing" htmlFor="post-subtype">
            <Input
              id="post-subtype"
              value={post.subtype}
              maxLength={100}
              placeholder="Reel Script, Essay, Fiction…"
              onChange={(e) => update({ subtype: e.target.value })}
            />
          </Field>
        </div>
        <Field label="Tags" htmlFor="post-tags">
          <TagInput
            id="post-tags"
            value={post.tags}
            known={tags}
            onChange={(next) => update({ tags: next })}
            onCreate={onCreateTag}
          />
        </Field>
        <Field
          label="Card description"
          htmlFor="post-excerpt"
          hint="Shown under the title on your site. Left empty, the subtitle is used."
        >
          <AutoTextarea
            id="post-excerpt"
            rows={2}
            value={post.excerpt}
            maxLength={2000}
            placeholder={post.dek}
            onChange={(e) => update({ excerpt: e.target.value })}
          />
        </Field>
        <Checkbox
          id="post-featured"
          label="Show on the homepage"
          checked={post.featured}
          onCheckedChange={(featured) => update({ featured, sort_order: 0 })}
        />
        <details className="border-t border-line/60 pt-4">
          <summary className="cursor-pointer py-1 font-semibold">Date, link and search</summary>
          <div className="mt-4 space-y-6">
            <Field
              label="Date shown"
              htmlFor="post-date"
              hint="Left empty, it is set when you publish. This does not schedule publishing."
            >
              <Input
                id="post-date"
                type="datetime-local"
                value={post.published_at ? localDateTime(post.published_at) : ''}
                onChange={(e) =>
                  update({
                    published_at: e.target.value ? new Date(e.target.value).toISOString() : null,
                  })
                }
              />
            </Field>
            <Field
              label="Web address"
              htmlFor="post-slug"
              hint={
                post.published_at
                  ? 'Changing this breaks links people have already shared.'
                  : `Your piece will be at /${post.category}/${post.slug || '…'}`
              }
            >
              <Input
                id="post-slug"
                value={post.slug}
                maxLength={180}
                onChange={(e) =>
                  update({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })
                }
                onBlur={() => update({ slug: post.slug.replace(/^-+|-+$/g, '') })}
              />
            </Field>
            <Field label="Title in search results" htmlFor="seo-title">
              <Input
                id="seo-title"
                value={post.seo_title}
                maxLength={300}
                placeholder={post.title}
                onChange={(e) => update({ seo_title: e.target.value })}
              />
            </Field>
            <Field label="Description in search results" htmlFor="seo-description">
              <AutoTextarea
                id="seo-description"
                rows={2}
                value={post.seo_description}
                maxLength={500}
                placeholder={post.excerpt || post.dek}
                onChange={(e) => update({ seo_description: e.target.value })}
              />
            </Field>
          </div>
        </details>
      </div>
    </div>
  );
}
