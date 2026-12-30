'use server';
import 'server-only';
import { MAX_STUDIO_IMAGE_BYTES } from '@/lib/content/media-limits';
import { inspectImage } from '@/lib/validation/media';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { z } from 'zod';
import { requireAdmin } from '@/lib/auth/admin';
import { createClient } from '@/lib/supabase/server';
import { savePostSchema, mediaMetadataSchema, tagSchema } from '@/lib/validation/content';
import { friendlyError as message } from '@/lib/content/errors';
import type { Json, Post, Media, Revision, Tag, SavePostInput } from '@/lib/content/types';
/** Runs after the response, because revalidating during it would reload the open editor. */
function refresh() {
  after(() => {
    for (const path of ['/', '/work', '/blog', '/contact', '/about', '/sitemap.xml', '/robots.txt'])
      revalidatePath(path);
    revalidatePath('/work/[slug]', 'page');
    revalidatePath('/blog/[slug]', 'page');
  });
}
export async function savePost(input: SavePostInput): Promise<{ post?: Post; error?: string }> {
  try {
    const { supabase } = await requireAdmin();
    const { expected_updated_at, tag_ids, ...payload } = savePostSchema.parse(input);
    const attempt = (slug: string) =>
      supabase.rpc('save_post', {
        payload: { ...payload, slug } as unknown as Json,
        expected_updated_at: expected_updated_at || null,
        tag_ids,
      });
    let { data, error } = await attempt(payload.slug);
    // Two drafts may share a title. Never change the address of something being published.
    if (error?.code === '23505' && payload.status === 'draft')
      ({ data, error } = await attempt(
        `${payload.slug.slice(0, 175)}-${crypto.randomUUID().slice(0, 4)}`,
      ));
    if (error) throw error;
    const saved = data as unknown as Post;
    if (saved.status === 'published') refresh();
    else if (payload.id) {
      const { data: history } = await supabase
        .from('revisions')
        .select('snapshot')
        .eq('post_id', payload.id)
        .order('created_at', { ascending: false })
        .limit(1);
      if ((history?.[0]?.snapshot as { status?: string })?.status === 'published') refresh();
    }
    return { post: saved };
  } catch (e) {
    return { error: message(e) };
  }
}
/** Saves edits to a live piece privately. Readers see them after savePost publishes them. */
export async function savePostDraft(
  input: SavePostInput,
): Promise<{ updated_at?: string; error?: string }> {
  try {
    const { supabase } = await requireAdmin();
    const { id, expected_updated_at, ...draft } = savePostSchema.parse(input);
    const { data, error } = await supabase.rpc('save_post_draft', {
      target_id: z.uuid().parse(id),
      draft: draft as unknown as Json,
      expected_updated_at: expected_updated_at || null,
    });
    if (error) throw error;
    return { updated_at: String(data) };
  } catch (e) {
    return { error: message(e) };
  }
}
export async function discardPostDraft(id: string): Promise<{ error?: string }> {
  try {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.from('post_drafts').delete().eq('post_id', z.uuid().parse(id));
    if (error) throw error;
    return {};
  } catch (e) {
    return { error: message(e) };
  }
}
export async function listRevisions(
  id: string,
): Promise<{ revisions?: Revision[]; error?: string }> {
  try {
    const { supabase } = await requireAdmin();
    const { data, error } = await supabase
      .from('revisions')
      .select('id,created_at,snapshot')
      .eq('post_id', z.uuid().parse(id))
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) throw error;
    return { revisions: data as unknown as Revision[] };
  } catch (e) {
    return { error: message(e) };
  }
}
export async function arrangeHomepage(
  category: Post['category'],
  ids: string[],
): Promise<{ error?: string }> {
  try {
    const { supabase } = await requireAdmin();
    const { error } = await supabase.rpc('arrange_homepage', {
      target_category: z.enum(['work', 'blog']).parse(category),
      ordered_ids: z.array(z.uuid()).max(50).parse(ids),
    });
    if (error) throw error;
    refresh();
    return {};
  } catch (e) {
    return { error: message(e) };
  }
}
export async function deletePost(id: string) {
  try {
    const { supabase } = await requireAdmin();
    z.uuid().parse(id);
    const { error } = await supabase.from('posts').delete().eq('id', id);
    if (error) throw error;
    refresh();
    return {};
  } catch (e) {
    return { error: message(e) };
  }
}
export async function duplicatePost(id: string): Promise<{ post?: Post; error?: string }> {
  try {
    const { supabase } = await requireAdmin();
    z.uuid().parse(id);
    const { data, error } = await supabase
      .from('posts')
      .select('*,post_tags(tag_id)')
      .eq('id', id)
      .single();
    if (error) throw error;
    const { id: oldId, created_at, updated_at, post_tags, ...fields } = data;
    void oldId;
    void created_at;
    void updated_at;
    return savePost({
      ...fields,
      status: 'draft',
      published_at: null,
      featured: false,
      slug: `${String(fields.slug).slice(0, 130)}-copy-${crypto.randomUUID().slice(0, 8)}`,
      tag_ids: (post_tags as unknown as { tag_id: string }[]).map((t) => t.tag_id),
    } as unknown as SavePostInput);
  } catch (e) {
    return { error: message(e) };
  }
}
export async function uploadMedia(formData: FormData): Promise<{ media?: Media; error?: string }> {
  try {
    const { supabase, user } = await requireAdmin();
    const file = formData.get('file');
    if (!(file instanceof File) || file.size < 1 || file.size > MAX_STUDIO_IMAGE_BYTES)
      throw new Error('Choose an image no larger than 4 MiB.');
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { mime, width, height } = await inspectImage(bytes, file.type);
    const id = crypto.randomUUID();
    const path = `${id}/${id}.${mime.split('/')[1]}`;
    const meta = mediaMetadataSchema.parse({
      id,
      alt: formData.get('alt') || '',
      caption: formData.get('caption') || '',
    });
    const { error: uploadError } = await supabase.storage
      .from('writing-media')
      .upload(path, bytes, { contentType: mime, upsert: false });
    if (uploadError) throw uploadError;
    const { data, error } = await supabase
      .from('media')
      .insert({
        ...meta,
        storage_path: path,
        filename: file.name.slice(0, 255),
        mime_type: mime,
        size: file.size,
        width,
        height,
        uploaded_by: user.id,
      })
      .select()
      .single();
    if (error) {
      await supabase.storage.from('writing-media').remove([path]);
      throw error;
    }
    return { media: data as unknown as Media };
  } catch (e) {
    return { error: message(e) };
  }
}
export async function updateMedia(input: {
  id: string;
  alt: string;
  caption: string;
}): Promise<{ media?: Media; error?: string }> {
  try {
    const { supabase } = await requireAdmin();
    const { id, ...fields } = mediaMetadataSchema.parse(input);
    const { data, error } = await supabase
      .from('media')
      .update(fields)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    refresh();
    return { media: data as unknown as Media };
  } catch (e) {
    return { error: message(e) };
  }
}
export async function deleteMedia(id: string) {
  try {
    const { supabase } = await requireAdmin();
    z.uuid().parse(id);
    const { data, error } = await supabase
      .from('media')
      .delete()
      .eq('id', id)
      .select('storage_path')
      .single();
    if (error) throw error;
    const { error: storageError } = await supabase.storage
      .from('writing-media')
      .remove([String(data.storage_path)]);
    if (storageError)
      throw new Error(
        'Media record removed, but storage cleanup failed. Ask the project owner to remove the orphaned object.',
      );
    refresh();
    return {};
  } catch (e) {
    return { error: message(e) };
  }
}
export async function saveTag(input: {
  id?: string;
  name: string;
  slug: string;
}): Promise<{ tag?: Tag; error?: string }> {
  try {
    const { supabase } = await requireAdmin();
    const fields = tagSchema.parse(input);
    const { data, error } = await supabase.from('tags').upsert(fields).select().single();
    if (error) throw error;
    refresh();
    return { tag: data as unknown as Tag };
  } catch (e) {
    return { error: message(e) };
  }
}
export async function deleteTag(id: string) {
  try {
    const { supabase } = await requireAdmin();
    z.uuid().parse(id);
    const { error } = await supabase.from('tags').delete().eq('id', id);
    if (error) throw error;
    refresh();
    return {};
  } catch (e) {
    return { error: message(e) };
  }
}
export async function saveSettings(input: { id: string; value: Record<string, Json> }) {
  try {
    const { supabase } = await requireAdmin();
    const fields = z
      .object({
        id: z.enum(['site', 'contact', 'homepage']),
        value: z.record(z.string(), z.json()),
      })
      .strict()
      .parse(input);
    if (JSON.stringify(fields.value).length > 20000) throw new Error('Settings are too large.');
    const { error } = await supabase.from('settings').upsert(fields);
    if (error) throw error;
    refresh();
    return {};
  } catch (e) {
    return { error: message(e) };
  }
}
export async function signIn(formData: FormData) {
  try {
    const fields = z
      .object({ email: z.email(), password: z.string().min(1).max(1024) })
      .parse({ email: formData.get('email'), password: formData.get('password') });
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(fields);
    if (error) throw new Error('Unable to sign in with those credentials.');
    try {
      await requireAdmin();
    } catch {
      await supabase.auth.signOut();
      throw new Error('Administrator access required.');
    }
    revalidatePath('/admin', 'layout');
    return {};
  } catch (e) {
    return { error: message(e) };
  }
}
export async function changePassword(password: string): Promise<{ error?: string }> {
  try {
    const { supabase } = await requireAdmin();
    if (typeof password !== 'string' || password.length < 10 || password.length > 72)
      throw new Error('Use between 10 and 72 characters.');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    return {};
  } catch (e) {
    return { error: message(e) };
  }
}
export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) return { error: message(error) };
  revalidatePath('/admin', 'layout');
  return {};
}
