import { MediaImage } from '@/components/ui/media-image';
import Link from 'next/link';
import type { Post } from '@/lib/content/types';
import { Grid, SectionHeading, EmptyState } from '@/components/ui/primitives';
export function ContentCard({ post }: { post: Post }) {
  return (
    <Link
      href={`/${post.category}/${post.slug}`}
      className="work-card group flex flex-col text-inherit no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus"
    >
      {post.cover_media_id ? (
        <div className="relative mb-3 aspect-square w-full overflow-hidden bg-ink">
          <MediaImage
            mediaId={post.cover_media_id}
            alt={post.cover_media?.alt || ''}
            fill
            sizes="(min-width: 896px) 261px, (min-width: 768px) 30vw, 90vw"
            className="object-cover transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none"
          />
        </div>
      ) : (
        <div className="mb-3 flex aspect-square items-end border border-line-strong/50 bg-surface p-5">
          <span className="font-cursive text-3xl leading-none text-secondary">
            {post.subtype || (post.category === 'work' ? 'Work' : 'Blog')}
          </span>
        </div>
      )}
      <h3 className="mb-1 text-base font-bold leading-snug text-ink underline-offset-2 group-hover:underline">
        {post.title}
      </h3>
      <p className="text-sm leading-relaxed text-secondary opacity-95">
        {post.excerpt || post.dek}
      </p>
    </Link>
  );
}
export const WorkCard = ContentCard;
export const BlogCard = ContentCard;
export function FeaturedSection({ category, posts }: { category: 'work' | 'blog'; posts: Post[] }) {
  return (
    <section id={category} className="scroll-mt-24">
      <SectionHeading href={`/${category}`}>
        {category === 'work' ? 'My Works' : 'My Blog'}
      </SectionHeading>
      {posts.length ? (
        <Grid className="mb-6">
          {posts.map((p) => (
            <ContentCard key={p.id} post={p} />
          ))}
        </Grid>
      ) : (
        <EmptyState title="Writing will appear here">
          Selected {category === 'work' ? 'professional work' : 'personal writing'} will appear here
          once published.
        </EmptyState>
      )}
    </section>
  );
}
