import { MediaImage } from '@/components/ui/media-image';
import Link from 'next/link';
import type { Post } from '@/lib/content/types';
import { readingTime } from '@/lib/content/metrics';
import { Avatar, Badge, PageHeading } from '@/components/ui/primitives';
import { ArticleBody, ImageCaption } from './body';
export function ArticleMetadata({ post, preview = false }: { post: Post; preview?: boolean }) {
  return (
    <div className="mb-9 flex items-center gap-3 border-b border-line pb-6 text-sm">
      <Avatar name="Chirag Mohan" />
      <div>
        <div className="font-bold">Chirag Mohan</div>
        <div className="text-sm text-secondary opacity-80">
          {preview && post.status !== 'published'
            ? 'Unpublished preview'
            : post.published_at
              ? `Published ${new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(post.published_at))}`
              : 'Publication date not set'}
        </div>
      </div>
    </div>
  );
}
export function ArticleHeader({ post }: { post: Post }) {
  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4 text-sm">
        <span className="border-b border-ink pb-0.5 text-xs font-semibold uppercase tracking-wider">
          {post.category === 'work' ? 'Work' : 'Blog'}
          {post.subtype ? ` · ${post.subtype}` : ''}
        </span>
        <span className="text-secondary opacity-70">{readingTime(post.body)} min read</span>
      </div>
      <PageHeading subtitle={post.dek}>{post.title}</PageHeading>
    </>
  );
}
export function Article({ post, preview = false }: { post: Post; preview?: boolean }) {
  return (
    <article>
      <ArticleHeader post={post} />
      <ArticleMetadata post={post} preview={preview} />
      {post.cover_media_id && (
        <figure className="mb-8">
          <MediaImage
            mediaId={post.cover_media_id}
            width={post.cover_media?.width || 1376}
            height={post.cover_media?.height || 768}
            alt={post.cover_media?.alt || ''}
            sizes="(max-width:768px) 90vw, 720px"
            className="block max-h-96 w-full object-cover"
            preload
          />
          {post.cover_caption && <ImageCaption>{post.cover_caption}</ImageCaption>}
        </figure>
      )}
      <ArticleBody document={post.body} />
      {post.tags.length > 0 && (
        <div className="my-10 flex flex-wrap gap-3 border-t border-line pt-6">
          {post.tags.map((tag) => (
            <Link href={`/${post.category}?tag=${tag.slug}`} key={tag.id}>
              <Badge>#{tag.name}</Badge>
            </Link>
          ))}
        </div>
      )}
    </article>
  );
}
