import type { Post } from '@/lib/content/types';
export function blankPost(): Post {
  return {
    id: '',
    category: 'work',
    subtype: '',
    status: 'draft',
    slug: '',
    title: '',
    dek: '',
    excerpt: '',
    body: { type: 'doc', content: [{ type: 'paragraph' }] },
    cover_media_id: null,
    cover_caption: '',
    published_at: null,
    created_at: '',
    updated_at: '',
    seo_title: '',
    seo_description: '',
    featured: false,
    sort_order: 0,
    tags: [],
  };
}
