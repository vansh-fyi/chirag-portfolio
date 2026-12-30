-- Private edits to live writing, bounded version history and homepage ordering.
-- Additive: apply it before deploying the matching application version.

-- One pending edit per published post. Kept out of public.posts because visitors can read
-- every column of a published row.
create table public.post_drafts(
  post_id uuid primary key references public.posts on delete cascade,
  payload jsonb not null check(jsonb_typeof(payload)='object'),
  updated_at timestamptz not null default clock_timestamp()
);
alter table public.post_drafts enable row level security;
create policy post_drafts_admin on public.post_drafts for all to authenticated using(public.is_admin()) with check(public.is_admin());
revoke all on public.post_drafts from anon;
grant select,insert,update,delete on public.post_drafts to authenticated;

-- The version an editor must hold: the pending edit's when there is one, otherwise the post's.
create function public.save_post_draft(target_id uuid,draft jsonb,expected_updated_at timestamptz) returns timestamptz language plpgsql security invoker set search_path='' as $$
declare current_post public.posts; pending timestamptz; saved timestamptz; begin
 if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
 select * into current_post from public.posts where id=target_id for update;
 if not found then raise exception 'Post not found'; end if;
 select d.updated_at into pending from public.post_drafts d where d.post_id=target_id;
 if current_post.status<>'published' or expected_updated_at is null or coalesce(pending,current_post.updated_at)<>expected_updated_at then raise exception 'This document changed elsewhere. Reload before saving.' using errcode='40001'; end if;
 insert into public.post_drafts(post_id,payload,updated_at) values(target_id,draft,clock_timestamp())
 on conflict(post_id) do update set payload=excluded.payload,updated_at=excluded.updated_at returning updated_at into saved;
 return saved;
end $$;
revoke all on function public.save_post_draft(uuid,jsonb,timestamptz) from public,anon;
grant execute on function public.save_post_draft(uuid,jsonb,timestamptz) to authenticated;

-- As before, plus: respect the pending edit's version, and clear it once the post is saved.
create or replace function public.save_post(payload jsonb,expected_updated_at timestamptz default null,tag_ids uuid[] default '{}') returns jsonb language plpgsql security invoker set search_path='' as $$
declare target uuid; current_post public.posts; saved public.posts; pending timestamptz; begin
 if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
 target=coalesce((payload->>'id')::uuid,gen_random_uuid());
 if payload ? 'id' then
 select * into current_post from public.posts where id=target for update;
 if not found then raise exception 'Post not found'; end if;
 select d.updated_at into pending from public.post_drafts d where d.post_id=target;
 if expected_updated_at is null or coalesce(pending,current_post.updated_at)<>expected_updated_at then raise exception 'This document changed elsewhere. Reload before saving.' using errcode='40001'; end if;
 end if;
 if (select count(*) from public.tags where id=any(tag_ids)) <> (select count(distinct x) from unnest(tag_ids) x) then raise exception 'Unknown tag'; end if;
 if payload->>'status'='published' then payload=jsonb_set(payload,'{published_at}',coalesce(nullif(payload->'published_at','null'::jsonb),to_jsonb(now()))); end if;
 if payload ? 'id' then
 update public.posts set category=payload->>'category',subtype=coalesce(payload->>'subtype',''),status=payload->>'status',slug=payload->>'slug',title=payload->>'title',dek=payload->>'dek',excerpt=payload->>'excerpt',body=payload->'body',cover_media_id=(payload->>'cover_media_id')::uuid,cover_caption=payload->>'cover_caption',published_at=(payload->>'published_at')::timestamptz,seo_title=payload->>'seo_title',seo_description=payload->>'seo_description',featured=(payload->>'featured')::boolean,sort_order=(payload->>'sort_order')::integer where id=target returning * into saved;
 delete from public.post_drafts where post_id=target;
 else
 insert into public.posts(id,category,subtype,status,slug,title,dek,excerpt,body,cover_media_id,cover_caption,published_at,seo_title,seo_description,featured,sort_order) values(target,payload->>'category',coalesce(payload->>'subtype',''),payload->>'status',payload->>'slug',payload->>'title',payload->>'dek',payload->>'excerpt',payload->'body',(payload->>'cover_media_id')::uuid,payload->>'cover_caption',(payload->>'published_at')::timestamptz,payload->>'seo_title',payload->>'seo_description',(payload->>'featured')::boolean,(payload->>'sort_order')::integer) returning * into saved;
 end if;
 delete from public.post_tags where post_id=target;
 insert into public.post_tags(post_id,tag_id) select target,x from (select distinct unnest(tag_ids) x) t;
 return to_jsonb(saved)||jsonb_build_object('tags',(select coalesce(jsonb_agg(to_jsonb(t)),'[]') from public.tags t where t.id=any(tag_ids)),'cover_media',(select jsonb_build_object('id',m.id,'alt',m.alt,'caption',m.caption,'width',to_jsonb(m)->'width','height',to_jsonb(m)->'height') from public.media m where m.id=saved.cover_media_id));
end $$;

-- Autosave used to copy the whole post on every pause in typing. Keep one version per ten
-- minutes of drafting, every version that was live or changed status, and the newest fifty.
create or replace function public.record_revision() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if (old.title,old.dek,old.body,old.cover_media_id,old.status) is not distinct from (new.title,new.dek,new.body,new.cover_media_id,new.status) then return new; end if;
 if old.status='published' or old.status<>new.status or not exists(select 1 from public.revisions r where r.post_id=old.id and r.created_at>now()-interval '10 minutes') then
 insert into public.revisions(post_id,snapshot,created_by) values(old.id,to_jsonb(old),auth.uid());
 delete from public.revisions where id in (select r.id from public.revisions r where r.post_id=old.id order by r.created_at desc offset 50);
 end if;
 return new; end $$;
create index revisions_post on public.revisions(post_id,created_at desc);

-- A pending edit also counts as using an image.
create or replace function public.protect_media_delete() returns trigger language plpgsql set search_path='' as $$ begin
 if exists(select 1 from public.posts p where p.cover_media_id=old.id or jsonb_path_exists(p.body,'$.**.mediaId ? (@ == $id)',jsonb_build_object('id',old.id::text)))
 or exists(select 1 from public.post_drafts d where d.payload->>'cover_media_id'=old.id::text or jsonb_path_exists(d.payload,'$.**.mediaId ? (@ == $id)',jsonb_build_object('id',old.id::text)))
 then raise exception 'Media is referenced by writing. Remove its references first.'; end if; return old; end $$;

-- Set one section's homepage pieces, in order. Negative positions keep them ahead of the
-- default 0, so the rest of the archive stays newest first.
create function public.arrange_homepage(target_category text,ordered_ids uuid[]) returns void language plpgsql security invoker set search_path='' as $$ begin
 if not public.is_admin() then raise exception 'Administrator access required' using errcode='42501'; end if;
 if (select count(*) from public.posts p where p.id=any(ordered_ids) and p.category=target_category and p.status='published')<>cardinality(ordered_ids) then raise exception 'Only published pieces from this section can be shown on the homepage.'; end if;
 update public.posts p set featured=n.featured,sort_order=n.sort_order
 from (select q.id,o.n is not null as featured,coalesce(o.n-cardinality(ordered_ids)-1,0)::integer as sort_order from public.posts q left join unnest(ordered_ids) with ordinality o(id,n) on o.id=q.id where q.category=target_category and q.status='published') n
 where p.id=n.id and (p.featured,p.sort_order) is distinct from (n.featured,n.sort_order);
 update public.post_drafts d set payload=d.payload||jsonb_build_object('featured',p.featured,'sort_order',p.sort_order),updated_at=clock_timestamp()
 from public.posts p where p.id=d.post_id and p.category=target_category and (d.payload->'featured',d.payload->'sort_order') is distinct from (to_jsonb(p.featured),to_jsonb(p.sort_order));
end $$;
revoke all on function public.arrange_homepage(text,uuid[]) from public,anon;
grant execute on function public.arrange_homepage(text,uuid[]) to authenticated;
