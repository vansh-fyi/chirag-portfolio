import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPublishedPost, getPublishedPosts } from '@/lib/content/queries';
import type { Category } from '@/lib/content/types';
import { Article } from './article';
import { ContactCTA } from '@/components/layout/contact';
import { ContentCard } from '@/components/portfolio/cards';
import { Grid, SectionHeading } from '@/components/ui/primitives';
export async function articleMetadata(category: Category, slug: string): Promise<Metadata> {
  const post = await getPublishedPost(category, slug);
  if (!post) return { title: 'Writing not found', robots: { index: false } };
  return {
    title: post.seo_title || post.title,
    description: post.seo_description || post.excerpt || post.dek,
    alternates: { canonical: `/${category}/${slug}` },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.dek,
      publishedTime: post.published_at || undefined,
      authors: ['Chirag Mohan'],
      images: post.cover_media_id ? [`/api/media/${post.cover_media_id}`] : undefined,
    },
  };
}
export async function ArticleDetail({ category, slug }: { category: Category; slug: string }) {
  const post = await getPublishedPost(category, slug);
  if (!post) notFound();
  const related = (await getPublishedPosts(category, { limit: 4 }))
    .filter((p) => p.id !== post.id)
    .slice(0, 3);
  const structured = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.dek,
    author: { '@type': 'Person', name: 'Chirag Mohan' },
    datePublished: post.published_at,
    dateModified: post.updated_at,
    mainEntityOfPage: `${process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'}/${category}/${slug}`,
  };
  return (
    <div className="mx-auto max-w-reading">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, '\\u003c') }}
      />
      <Article post={post} />
      {related.length > 0 && (
        <section className="mt-12">
          <SectionHeading>More writing</SectionHeading>
          <Grid>
            {related.map((p) => (
              <ContentCard key={p.id} post={p} />
            ))}
          </Grid>
        </section>
      )}
      <div className="my-12 w-24 border-t border-line-strong" />
      <ContactCTA>
        Need someone to script your next high-retention video or draft an investigative story? Shoot
        me a message!
      </ContactCTA>
    </div>
  );
}
