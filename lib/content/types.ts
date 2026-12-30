export type Category = 'work' | 'blog';
export type PostStatus = 'draft' | 'published' | 'archived';
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
export interface ContentNode {
  type: string;
  text?: string;
  attrs?: Record<string, Json>;
  marks?: { type: string; attrs?: Record<string, Json> }[];
  content?: ContentNode[];
}
export interface ContentDocument extends ContentNode {
  type: 'doc';
  content: ContentNode[];
}
export interface Tag {
  id: string;
  name: string;
  slug: string;
}
export interface Media {
  id: string;
  storage_path: string;
  filename: string;
  mime_type: string;
  size: number;
  width: number | null;
  height: number | null;
  uploaded_by: string | null;
  alt: string;
  caption: string;
  created_at: string;
  updated_at: string;
}
export type CoverMedia = Pick<Media, 'id' | 'alt' | 'caption' | 'width' | 'height'>;
export interface Post {
  id: string;
  category: Category;
  status: PostStatus;
  subtype: string;
  slug: string;
  title: string;
  dek: string;
  excerpt: string;
  body: ContentDocument;
  cover_media_id: string | null;
  cover_caption: string;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  seo_title: string;
  seo_description: string;
  featured: boolean;
  sort_order: number;
  tags: Tag[];
  cover_media?: CoverMedia | null;
  /** Studio only: saved edits to a live piece that readers cannot see yet. */
  pending_edits?: boolean;
}
export interface Revision {
  id: string;
  created_at: string;
  snapshot: Omit<Post, 'tags' | 'cover_media'>;
}
export interface SiteSettings {
  id: string;
  value: Record<string, Json>;
  updated_at: string;
}
export type SavePostInput = Pick<Post, 'category' | 'slug' | 'title' | 'body'> &
  Partial<
    Omit<Post, 'id' | 'created_at' | 'updated_at' | 'tags' | 'cover_media' | 'pending_edits'>
  > & {
    id?: string;
    expected_updated_at?: string;
    tag_ids?: string[];
  };
export type ActionResult<T = never> = { error?: string } & T;
