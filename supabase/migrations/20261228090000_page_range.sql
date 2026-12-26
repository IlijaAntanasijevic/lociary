-- A note can cover several pages: "page" is the first, "page_to" the last. Empty means one page.
alter table public.notes
  add column page_to integer,
  add constraint notes_page_range check (page_to is null or (page is not null and page_to > page));
