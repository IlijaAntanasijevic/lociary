-- Every note belongs to one source: a book, a video or a paper notebook.
-- Books and notebooks place it by page, videos by time.

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  type text not null check (type in ('book', 'video', 'notebook')),
  title text not null check (btrim(title) <> ''),
  author text not null default '',
  url text check (url ~* '^https?://'), -- keeps javascript: links out
  color text check (color in ('blue', 'black', 'green', 'yellow', 'purple')),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  constraint sources_notebook_color check ((type = 'notebook') = (color is not null))
);

create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  source_id uuid not null,
  name text not null check (btrim(name) <> ''),
  created_at timestamptz not null default now(),
  unique (id, source_id, user_id),
  foreign key (source_id, user_id) references public.sources (id, user_id)
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  source_id uuid not null,
  chapter_id uuid,
  kind text not null default 'quote' check (kind in ('quote', 'thought')),
  title text not null default '',
  body text not null default '', -- Markdown: bold, italic, lists. Empty means it is not typed up yet.
  starred boolean not null default false,
  page integer check (page > 0),
  seconds integer check (seconds >= 0),
  created_at timestamptz not null default now(),
  -- user_id is part of every link, so a row can never point at someone else's data.
  foreign key (source_id, user_id) references public.sources (id, user_id),
  foreign key (chapter_id, source_id, user_id) references public.chapters (id, source_id, user_id),
  constraint notes_has_content check (btrim(title) <> '' or btrim(body) <> ''),
  constraint notes_page_or_time check (page is null or seconds is null)
);

create index on public.sources (user_id);
create index on public.chapters (user_id);
create index on public.notes (user_id);

alter table public.sources enable row level security;
alter table public.chapters enable row level security;
alter table public.notes enable row level security;

create policy "own rows" on public.sources to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.chapters to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own rows" on public.notes to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.sources, public.chapters, public.notes from anon, authenticated;
grant select, insert, update, delete on public.sources, public.chapters, public.notes to authenticated;
