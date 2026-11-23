-- Bootstrap an administrator explicitly, using SQL as the project owner:
-- insert into public.profiles(id,role) values ('AUTH_USER_UUID','admin');
create table public.profiles (id uuid primary key references auth.users on delete cascade, role text not null default 'reader' check(role in ('admin','reader')), created_at timestamptz not null default now());
create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin') $$;
create table public.media (id uuid primary key default gen_random_uuid(),storage_path text unique not null,filename text not null,mime_type text not null check(mime_type in ('image/jpeg','image/png','image/webp','image/gif')),size bigint not null check(size>0 and size<=10485760),alt text not null default '',caption text not null default '',created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.posts (id uuid primary key default gen_random_uuid(),category text not null check(category in ('work','blog')),subtype text not null default '' check(length(subtype)<=100),status text not null default 'draft' check(status in ('draft','published','archived')),slug text not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),title text not null check(length(title) between 1 and 300),dek text not null default '',excerpt text not null default '',body jsonb not null default '{"type":"doc","content":[]}' check(body->>'type'='doc' and jsonb_typeof(body->'content')='array'),cover_media_id uuid references public.media on delete restrict,cover_caption text not null default '',published_at timestamptz,seo_title text not null default '',seo_description text not null default '',featured boolean not null default false,sort_order integer not null default 0,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(category,slug),check(status<>'published' or published_at is not null));
create index posts_public on public.posts(category,status,sort_order,published_at desc);
create table public.tags(id uuid primary key default gen_random_uuid(),name text not null check(length(name) between 1 and 80),slug text unique not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'));
create table public.post_tags(post_id uuid references public.posts on delete cascade,tag_id uuid references public.tags on delete cascade,primary key(post_id,tag_id));
create table public.settings(id text primary key check(id in ('site','contact','homepage')),value jsonb not null default '{}' check(jsonb_typeof(value)='object'),updated_at timestamptz not null default now());
create table public.revisions(id uuid primary key default gen_random_uuid(),post_id uuid not null references public.posts on delete cascade,snapshot jsonb not null,created_by uuid references auth.users,created_at timestamptz not null default now());
create function public.touch_updated_at() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=clock_timestamp(); return new; end $$;
create trigger posts_touch before update on public.posts for each row execute function public.touch_updated_at();
create trigger media_touch before update on public.media for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.settings for each row execute function public.touch_updated_at();
create function public.record_revision() returns trigger language plpgsql security definer set search_path='' as $$ begin insert into public.revisions(post_id,snapshot,created_by) values(old.id,to_jsonb(old),auth.uid()); return new; end $$;
create trigger posts_revision before update on public.posts for each row execute function public.record_revision();
-- Media references are IDs, never arbitrary URLs. A private object is visible only
-- while its ID occurs in a currently published post, including nested nodes.
create function public.media_is_public(media_id uuid) returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.posts p where p.status='published' and (p.cover_media_id=media_id or jsonb_path_exists(p.body,'$.**.mediaId ? (@ == $id)',jsonb_build_object('id',media_id::text)))) $$;
create function public.protect_media_delete() returns trigger language plpgsql set search_path='' as $$ begin if exists(select 1 from public.posts p where p.cover_media_id=old.id or jsonb_path_exists(p.body,'$.**.mediaId ? (@ == $id)',jsonb_build_object('id',old.id::text))) then raise exception 'Media is referenced by writing. Remove its references first.'; end if; return old; end $$;
create trigger media_delete before delete on public.media for each row execute function public.protect_media_delete();
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.media enable row level security;
alter table public.tags enable row level security;
alter table public.post_tags enable row level security;
alter table public.settings enable row level security;
alter table public.revisions enable row level security;
create policy profiles_self on public.profiles for select to authenticated using(id=auth.uid() or public.is_admin());
-- No API role can promote itself or create administrators.
create policy posts_public on public.posts for select using(status='published' or public.is_admin());
create policy posts_admin on public.posts for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy media_read on public.media for select using(public.is_admin() or public.media_is_public(id));
create policy media_admin on public.media for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy tags_read on public.tags for select using(true);
create policy tags_admin on public.tags for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy post_tags_read on public.post_tags for select using(exists(select 1 from public.posts where id=post_id));
create policy post_tags_admin on public.post_tags for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy settings_read on public.settings for select using(true);
create policy settings_admin on public.settings for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy revisions_admin on public.revisions for select to authenticated using(public.is_admin());
grant select on public.profiles,public.posts,public.media,public.tags,public.post_tags,public.settings,public.revisions to anon,authenticated;
grant insert,update,delete on public.posts,public.media,public.tags,public.post_tags,public.settings to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('writing-media','writing-media',false,10485760,array['image/jpeg','image/png','image/webp','image/gif']) on conflict(id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
create policy writing_media_read on storage.objects for select using(bucket_id='writing-media' and (public.is_admin() or exists(select 1 from public.media m where m.storage_path=name and public.media_is_public(m.id))));
create policy writing_media_insert on storage.objects for insert to authenticated with check(bucket_id='writing-media' and public.is_admin());
create policy writing_media_delete on storage.objects for delete to authenticated using(bucket_id='writing-media' and public.is_admin() and not exists(select 1 from public.media m where m.storage_path=name));
create function public.save_post(payload jsonb,expected_updated_at timestamptz default null,tag_ids uuid[] default '{}') returns jsonb language plpgsql security invoker set search_path='' as $$
declare target uuid; current_post public.posts; saved public.posts; begin
 if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
 target=coalesce((payload->>'id')::uuid,gen_random_uuid());
 if payload ? 'id' then
 select * into current_post from public.posts where id=target for update;
 if not found then raise exception 'Post not found'; end if;
 if expected_updated_at is null or current_post.updated_at<>expected_updated_at then raise exception 'This document changed elsewhere. Reload before saving.' using errcode='40001'; end if;
 end if;
 if (select count(*) from public.tags where id=any(tag_ids)) <> (select count(distinct x) from unnest(tag_ids) x) then raise exception 'Unknown tag'; end if;
 if payload->>'status'='published' then payload=jsonb_set(payload,'{published_at}',coalesce(nullif(payload->'published_at','null'::jsonb),to_jsonb(now()))); end if;
 if payload ? 'id' then
 update public.posts set category=payload->>'category',subtype=coalesce(payload->>'subtype',''),status=payload->>'status',slug=payload->>'slug',title=payload->>'title',dek=payload->>'dek',excerpt=payload->>'excerpt',body=payload->'body',cover_media_id=(payload->>'cover_media_id')::uuid,cover_caption=payload->>'cover_caption',published_at=(payload->>'published_at')::timestamptz,seo_title=payload->>'seo_title',seo_description=payload->>'seo_description',featured=(payload->>'featured')::boolean,sort_order=(payload->>'sort_order')::integer where id=target returning * into saved;
 else
 insert into public.posts(id,category,subtype,status,slug,title,dek,excerpt,body,cover_media_id,cover_caption,published_at,seo_title,seo_description,featured,sort_order) values(target,payload->>'category',coalesce(payload->>'subtype',''),payload->>'status',payload->>'slug',payload->>'title',payload->>'dek',payload->>'excerpt',payload->'body',(payload->>'cover_media_id')::uuid,payload->>'cover_caption',(payload->>'published_at')::timestamptz,payload->>'seo_title',payload->>'seo_description',(payload->>'featured')::boolean,(payload->>'sort_order')::integer) returning * into saved;
 end if;
 delete from public.post_tags where post_id=target;
 insert into public.post_tags(post_id,tag_id) select target,x from (select distinct unnest(tag_ids) x) t;
 return to_jsonb(saved)||jsonb_build_object('tags',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from public.tags t where t.id=any(tag_ids)),'cover_media',(select jsonb_build_object('id',m.id,'alt',m.alt,'caption',m.caption,'width',to_jsonb(m)->'width','height',to_jsonb(m)->'height') from public.media m where m.id=saved.cover_media_id));
end $$;
revoke all on function public.save_post(jsonb,timestamptz,uuid[]) from public,anon;
grant execute on function public.save_post(jsonb,timestamptz,uuid[]) to authenticated;
