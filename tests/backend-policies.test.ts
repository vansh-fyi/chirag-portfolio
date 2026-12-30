import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';

// Executes the actual migration against PostgreSQL/WASM. The bootstrap supplies
// only Supabase-owned schemas and roles, not copies of application policies.
const db = new PGlite();
const admin = '10000000-0000-4000-8000-000000000001';
const reader = '10000000-0000-4000-8000-000000000002';
const media = '10000000-0000-4000-8000-000000000003';
const tag = '10000000-0000-4000-8000-000000000004';
const published = '10000000-0000-4000-8000-000000000005';
const draft = '10000000-0000-4000-8000-000000000006';
async function asRole<T>(
  role: 'anon' | 'authenticated',
  uid: string | null,
  sql: string,
  params: unknown[] = [],
) {
  await db.exec(`set role ${role}`);
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [uid || '']);
  try {
    return await db.query<T>(sql, params);
  } finally {
    await db.exec('reset role');
  }
}
beforeAll(async () => {
  await db.exec(`create role anon; create role authenticated;
 create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 grant usage on schema public,auth to anon,authenticated;
 grant execute on function auth.uid() to anon,authenticated;
 create schema storage;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant usage on schema storage to anon,authenticated;
 grant select,insert,delete on storage.objects to anon,authenticated;`);
  await db.exec(readFileSync('supabase/migrations/202611230001_backend.sql', 'utf8'));
  await db.exec(readFileSync('supabase/migrations/202611230002_media_metadata.sql', 'utf8'));
  await db.exec(readFileSync('supabase/migrations/202612300001_studio_drafts.sql', 'utf8'));
  await db.query('insert into auth.users values ($1),($2)', [admin, reader]);
  await db.query("insert into public.profiles(id,role) values($1,'admin'),($2,'reader')", [
    admin,
    reader,
  ]);
  await db.query(
    "insert into public.media(id,storage_path,filename,mime_type,size) values($1,'private/image.png','image.png','image/png',123)",
    [media],
  );
  await db.query(
    "insert into storage.objects(bucket_id,name) values('writing-media','private/image.png')",
  );
  await db.query("insert into public.tags values($1,'Test','test')", [tag]);
  await db.query(
    "insert into public.posts(id,category,status,slug,title,published_at,body) values($1,'work','published','visible','Visible',now(),$3::jsonb),($2,'blog','draft','hidden','Hidden',null,'{\"type\":\"doc\",\"content\":[]}')",
    [
      published,
      draft,
      JSON.stringify({ type: 'doc', content: [{ type: 'image', attrs: { mediaId: media } }] }),
    ],
  );
}, 30000);
afterAll(async () => {
  await db.close();
});
describe('database RLS and mutation contracts', () => {
  it('anonymous reads only published posts and their nested media references', async () => {
    const posts = await asRole<{ id: string }>('anon', null, 'select id from public.posts');
    expect(posts.rows.map((r) => r.id)).toEqual([published]);
    expect((await asRole('anon', null, 'select * from public.media')).rows).toHaveLength(1);
    expect((await asRole('anon', null, 'select * from storage.objects')).rows).toHaveLength(1);
  });
  it('ordinary authenticated users cannot read drafts, promote themselves or write', async () => {
    expect((await asRole('authenticated', reader, 'select * from public.posts')).rows).toHaveLength(
      1,
    );
    await expect(
      asRole('authenticated', reader, "update public.profiles set role='admin' where id=$1", [
        reader,
      ]),
    ).rejects.toThrow();
    await expect(
      asRole(
        'authenticated',
        reader,
        "insert into public.posts(category,slug,title) values('blog','forbidden','Forbidden')",
      ),
    ).rejects.toThrow();
    await expect(
      asRole('authenticated', reader, 'select public.save_post($1::jsonb,null,$2::uuid[])', [
        {},
        [],
      ]),
    ).rejects.toThrow(/Administrator/);
  });
  it('admin reads drafts and atomically saves tags with optimistic concurrency', async () => {
    expect((await asRole('authenticated', admin, 'select * from public.posts')).rows).toHaveLength(
      2,
    );
    const row = (
      await db.query<{ updated_at: string }>(
        'select updated_at::text from public.posts where id=$1',
        [draft],
      )
    ).rows[0];
    const payload = {
      id: draft,
      category: 'blog',
      subtype: 'Essay',
      status: 'draft',
      slug: 'hidden',
      title: 'Revised',
      dek: '',
      excerpt: '',
      body: {
        type: 'doc',
        content: [
          {
            type: 'table',
            content: [
              {
                type: 'tableRow',
                content: ['Script', 'Screenplay'].map((text) => ({
                  type: 'tableHeader',
                  content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
                })),
              },
            ],
          },
        ],
      },
      cover_media_id: media,
      cover_caption: '',
      published_at: null,
      seo_title: '',
      seo_description: '',
      featured: false,
      sort_order: 0,
    };
    const saved = await asRole<{ save_post: { cover_media: { id: string; alt: string } } }>(
      'authenticated',
      admin,
      'select public.save_post($1::jsonb,$2::timestamptz,$3::uuid[])',
      [payload, row.updated_at, [tag]],
    );
    expect(saved.rows[0].save_post.cover_media.id).toBe(media);
    expect(saved.rows[0].save_post.cover_media.alt).toBe('');
    expect(
      (await asRole('authenticated', admin, 'select body from public.posts where id=$1', [draft]))
        .rows,
    ).toEqual([{ body: payload.body }]);
    expect(
      (await db.query('select * from public.post_tags where post_id=$1', [draft])).rows,
    ).toHaveLength(1);
    expect(
      (await db.query('select * from public.revisions where post_id=$1', [draft])).rows,
    ).toHaveLength(1);
    await expect(
      asRole(
        'authenticated',
        admin,
        'select public.save_post($1::jsonb,$2::timestamptz,$3::uuid[])',
        [payload, row.updated_at, []],
      ),
    ).rejects.toThrow(/changed elsewhere/);
    expect(
      (await db.query('select * from public.post_tags where post_id=$1', [draft])).rows,
    ).toHaveLength(1);
  });
  it('rejects unknown tags without changing the post', async () => {
    const row = (
      await db.query<{ updated_at: string }>(
        'select updated_at::text from public.posts where id=$1',
        [draft],
      )
    ).rows[0];
    await expect(
      asRole(
        'authenticated',
        admin,
        'select public.save_post($1::jsonb,$2::timestamptz,$3::uuid[])',
        [
          { id: draft, title: 'Must not persist' },
          row.updated_at,
          ['99999999-0000-4000-8000-000000000000'],
        ],
      ),
    ).rejects.toThrow(/Unknown tag/);
    expect(
      (await db.query<{ title: string }>('select title from public.posts where id=$1', [draft]))
        .rows[0].title,
    ).toBe('Revised');
  });
  it('protects referenced media and revokes access immediately on unpublish', async () => {
    await expect(
      asRole('authenticated', admin, 'delete from public.media where id=$1', [media]),
    ).rejects.toThrow(/referenced/);
    expect(
      (
        await asRole(
          'authenticated',
          admin,
          "delete from storage.objects where name='private/image.png' returning *",
        )
      ).rows,
    ).toHaveLength(0);
    await asRole('authenticated', admin, "update public.posts set status='draft' where id=$1", [
      published,
    ]);
    expect((await asRole('anon', null, 'select * from public.media')).rows).toHaveLength(0);
    expect((await asRole('anon', null, 'select * from storage.objects')).rows).toHaveLength(0);
  });

  const fields = {
    category: 'work',
    subtype: '',
    slug: 'live-piece',
    dek: '',
    excerpt: '',
    body: { type: 'doc', content: [] },
    cover_media_id: null,
    cover_caption: '',
    published_at: null,
    seo_title: '',
    seo_description: '',
    featured: false,
    sort_order: 0,
  };
  const save = (payload: object, version: string | null) =>
    asRole<{ saved: { id: string; title: string; updated_at: string } }>(
      'authenticated',
      admin,
      "select public.save_post($1::jsonb,$2::timestamptz,'{}') as saved",
      [payload, version],
    ).then((r) => r.rows[0].saved);
  const saveDraft = (id: string, draft: object, version: string, uid = admin) =>
    asRole<{ version: string }>(
      'authenticated',
      uid,
      'select to_jsonb(public.save_post_draft($1,$2::jsonb,$3::timestamptz)) as version',
      [id, draft, version],
    ).then((r) => r.rows[0].version);
  it('keeps edits to live writing private, versioned and cleared on publishing', async () => {
    const post = await save({ ...fields, title: 'Live', status: 'published' }, null);
    const draft = { ...fields, title: 'Secret edit', status: 'published', cover_media_id: media };
    await expect(saveDraft(post.id, draft, post.updated_at, reader)).rejects.toThrow(
      /Administrator/,
    );
    const version = await saveDraft(post.id, draft, post.updated_at);
    await expect(saveDraft(post.id, draft, post.updated_at)).rejects.toThrow(/changed elsewhere/);
    await expect(asRole('anon', null, 'select * from public.post_drafts')).rejects.toThrow();
    expect(
      (await asRole('authenticated', reader, 'select * from public.post_drafts')).rows,
    ).toHaveLength(0);
    expect(
      (await asRole('anon', null, 'select title from public.posts where id=$1', [post.id])).rows,
    ).toEqual([{ title: 'Live' }]);
    await db.query('update public.posts set cover_media_id=null where cover_media_id=$1', [media]);
    await db.query('update public.posts set body=\'{"type":"doc","content":[]}\' where id=$1', [
      published,
    ]);
    await expect(
      asRole('authenticated', admin, 'delete from public.media where id=$1', [media]),
    ).rejects.toThrow(/referenced/);
    await expect(save({ ...draft, id: post.id }, post.updated_at)).rejects.toThrow(
      /changed elsewhere/,
    );
    expect((await save({ ...draft, id: post.id }, version)).title).toBe('Secret edit');
    expect(
      (await asRole('authenticated', admin, 'select * from public.post_drafts')).rows,
    ).toHaveLength(0);
  });
  it('keeps history bounded while drafting', async () => {
    let post = await save({ ...fields, slug: 'long-night', title: 'v0', status: 'draft' }, null);
    for (let i = 1; i <= 5; i++)
      post = await save(
        { ...fields, id: post.id, slug: 'long-night', title: `v${i}`, status: 'draft' },
        post.updated_at,
      );
    const { rows } = await db.query('select * from public.revisions where post_id=$1', [post.id]);
    expect(rows).toHaveLength(1);
  });
  it('arranges the homepage for admins, with published pieces from one section only', async () => {
    const a = await save({ ...fields, slug: 'a', title: 'A', status: 'published' }, null);
    const b = await save({ ...fields, slug: 'b', title: 'B', status: 'published' }, null);
    const arrange = (ids: string[], uid = admin, category = 'work') =>
      asRole('authenticated', uid, 'select public.arrange_homepage($1,$2::uuid[])', [
        category,
        ids,
      ]);
    await expect(arrange([a.id], reader)).rejects.toThrow(/Administrator/);
    await expect(arrange([a.id], admin, 'blog')).rejects.toThrow(/Only published/);
    await arrange([b.id, a.id]);
    const shown = () =>
      asRole<{ title: string }>(
        'anon',
        null,
        'select title from public.posts where featured order by sort_order',
      ).then((r) => r.rows.map((row) => row.title));
    expect(await shown()).toEqual(['B', 'A']);
    await arrange([a.id]);
    expect(await shown()).toEqual(['A']);
  });
});
