import 'server-only';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { requireAdminPage } from '@/lib/auth/admin';
import type { Category, Post, Tag, Media, SiteSettings } from './types';
export { isSupabaseConfigured };
const coverSelection = 'cover_media:media!posts_cover_media_id_fkey(id,alt,caption,width,height)';
const selection = `*,${coverSelection},post_tags(tags(*))`;
function post(row: Record<string, unknown>): Post {
  const { post_tags, ...rest } = row;
  return {
    ...rest,
    tags: ((post_tags || []) as { tags: Tag }[]).map((x) => x.tags),
  } as unknown as Post;
}
export async function getPublishedPosts(
  category?: Category,
  options: {
    featured?: boolean;
    limit?: number;
    offset?: number;
    search?: string;
    tag?: string;
    subtype?: string;
  } = {},
): Promise<Post[]> {
  if (!isSupabaseConfigured()) return [];
  const db = await createClient();
  let q = db
    .from('posts')
    .select(options.tag ? `*,${coverSelection},post_tags!inner(tags!inner(*))` : selection)
    .eq('status', 'published')
    .order('sort_order')
    .order('published_at', { ascending: false })
    .order('id');
  if (options.tag) q = q.eq('post_tags.tags.slug', options.tag);
  if (options.subtype) q = q.eq('subtype', options.subtype);
  if (category) q = q.eq('category', category);
  if (options.featured !== undefined) q = q.eq('featured', options.featured);
  if (options.search) q = q.ilike('title', `%${options.search.replace(/[%_]/g, '')}%`);
  q = q.range(options.offset || 0, (options.offset || 0) + Math.min(options.limit || 100, 100) - 1);
  const { data, error } = await q;
  if (error) throw new Error('Unable to load published writing.');
  return (data || []).map((row) => post(row));
}
export async function getPublishedPost(category: Category, slug: string): Promise<Post | null> {
  if (!isSupabaseConfigured()) return null;
  const db = await createClient();
  const { data, error } = await db
    .from('posts')
    .select(selection)
    .eq('status', 'published')
    .eq('category', category)
    .eq('slug', slug)
    .maybeSingle();
  if (error) throw new Error('Unable to load writing.');
  return data ? post(data) : null;
}
export async function getFeaturedPosts(category?: Category) {
  return getPublishedPosts(category, { featured: true, limit: 3 });
}
export async function getAdminPosts(): Promise<Post[]> {
  const { supabase } = await requireAdminPage();
  const { data, error } = await supabase
    .from('posts')
    .select(selection)
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((row) => post(row));
}
export async function getAdminPost(id: string): Promise<Post | null> {
  if (!z.uuid().safeParse(id).success) notFound();
  const { supabase } = await requireAdminPage();
  const { data, error } = await supabase.from('posts').select(selection).eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? post(data) : null;
}
export async function getTags(): Promise<Tag[]> {
  if (!isSupabaseConfigured()) return [];
  const db = await createClient();
  const { data, error } = await db.from('tags').select('*').order('name');
  if (error) throw error;
  return data as unknown as Tag[];
}
export async function getMedia(): Promise<Media[]> {
  const { supabase } = await requireAdminPage();
  const { data, error } = await supabase
    .from('media')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data as unknown as Media[];
}
export async function getSettings(): Promise<SiteSettings[]> {
  if (!isSupabaseConfigured()) return [];
  const db = await createClient();
  const { data, error } = await db.from('settings').select('*');
  if (error) throw error;
  return data as unknown as SiteSettings[];
}
export function mediaUrl(id: string) {
  return `/api/media/${id}`;
}
