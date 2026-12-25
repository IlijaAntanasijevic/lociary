-- The number of a cover photo in Open Library. Without it the app draws a cover.
alter table public.sources add column cover_id integer check (cover_id > 0);

-- Deleting a chapter keeps its notes in the book.
alter table public.notes
  drop constraint notes_chapter_id_source_id_user_id_fkey,
  add constraint notes_chapter_id_source_id_user_id_fkey foreign key (chapter_id, source_id, user_id)
    references public.chapters (id, source_id, user_id) on delete set null (chapter_id);

-- Each function runs as one transaction and with the caller's rights, so RLS still decides which rows it can touch.
create function public.delete_source(source uuid) returns void language sql set search_path = '' as $$
  delete from public.notes where source_id = source;
  delete from public.chapters where source_id = source;
  delete from public.sources where id = source;
$$;

-- Moves everything from a source that was added twice. Chapters with the same name become one.
create function public.merge_source(source uuid, target uuid) returns void language sql set search_path = '' as $$
  with twins as (
    select c.id, min(t.id::text)::uuid as twin
    from public.chapters c join public.chapters t on t.source_id = target and lower(btrim(t.name)) = lower(btrim(c.name))
    where c.source_id = source group by c.id
  ), moved as (
    update public.chapters set source_id = target where source_id = source and id not in (select id from twins)
  )
  update public.notes n set source_id = target, chapter_id = coalesce((select twin from twins where twins.id = n.chapter_id), n.chapter_id)
  where source_id = source;
  delete from public.chapters where source_id = source;
  delete from public.sources where id = source;
$$;

revoke execute on function public.delete_source, public.merge_source from public, anon;
grant execute on function public.delete_source, public.merge_source to authenticated;
