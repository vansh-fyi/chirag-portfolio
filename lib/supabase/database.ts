import type { Json, Post, Media, Tag, SiteSettings } from '@/lib/content/types';
type PostRow = Omit<Post, 'tags' | 'body' | 'cover_media' | 'pending_edits'> & { body: Json };
type Relation = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: false;
  referencedRelation: string;
  referencedColumns: string[];
};
type Table<Row, Required extends keyof Row = never, Relationships extends Relation[] = []> = {
  Row: { [K in keyof Row]: Row[K] };
  Insert: Pick<Row, Required> & Partial<Row>;
  Update: Partial<Row>;
  Relationships: Relationships;
};
export type Database = {
  public: {
    Tables: {
      profiles: Table<{ id: string; role: 'admin' | 'reader'; created_at: string }, 'id'>;
      posts: Table<
        PostRow,
        'category' | 'slug' | 'title',
        [
          {
            foreignKeyName: 'posts_cover_media_id_fkey';
            columns: ['cover_media_id'];
            isOneToOne: false;
            referencedRelation: 'media';
            referencedColumns: ['id'];
          },
        ]
      >;
      media: Table<Media, 'storage_path' | 'filename' | 'mime_type' | 'size'>;
      tags: Table<Tag, 'name' | 'slug'>;
      post_tags: Table<
        { post_id: string; tag_id: string },
        'post_id' | 'tag_id',
        [
          {
            foreignKeyName: 'post_tags_post_id_fkey';
            columns: ['post_id'];
            isOneToOne: false;
            referencedRelation: 'posts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'post_tags_tag_id_fkey';
            columns: ['tag_id'];
            isOneToOne: false;
            referencedRelation: 'tags';
            referencedColumns: ['id'];
          },
        ]
      >;
      settings: Table<SiteSettings, 'id'>;
      post_drafts: Table<
        { post_id: string; payload: Json; updated_at: string },
        'post_id' | 'payload'
      >;
      revisions: Table<
        {
          id: string;
          post_id: string;
          snapshot: Json;
          created_by: string | null;
          created_at: string;
        },
        'post_id' | 'snapshot'
      >;
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean };
      save_post: {
        Args: { payload: Json; expected_updated_at: string | null; tag_ids: string[] };
        Returns: Json;
      };
      save_post_draft: {
        Args: { target_id: string; draft: Json; expected_updated_at: string | null };
        Returns: string;
      };
      arrange_homepage: {
        Args: { target_category: string; ordered_ids: string[] };
        Returns: undefined;
      };
      media_is_public: { Args: { media_id: string }; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
