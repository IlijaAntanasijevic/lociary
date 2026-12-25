-- Not everything copied from a book is a quote: "text" is a plain passage or an explanation.
alter table public.notes
  drop constraint notes_kind_check,
  add constraint notes_kind_check check (kind in ('quote', 'text', 'thought'));
