import type { MetadataRoute } from 'next';
import { getPublishedPosts } from '@/lib/content/queries';
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const posts = [];
  for (let offset = 0; ; offset += 100) {
    const batch = await getPublishedPosts(undefined, { limit: 100, offset });
    posts.push(...batch);
    if (batch.length < 100) break;
  }
  return [
    ...['', '/work', '/blog', '/about', '/contact'].map((path) => ({ url: `${base}${path}` })),
    ...posts.map((p) => ({ url: `${base}/${p.category}/${p.slug}`, lastModified: p.updated_at })),
  ];
}
