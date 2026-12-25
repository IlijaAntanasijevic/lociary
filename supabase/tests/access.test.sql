begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

insert into auth.users (id, email) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'ana@lociary.test'),
  ('bbbbbbbb-0000-0000-0000-000000000002', 'bo@lociary.test');

-- Every public table must have RLS on, including tables added later.
select is_empty(
  $$select relname from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity$$,
  'RLS is on for every table');

set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
insert into sources (id, type, title, color) values
  ('11111111-0000-0000-0000-000000000001', 'book', 'Ana book', null),
  ('11111111-0000-0000-0000-000000000002', 'book', 'Ana second book', null),
  ('33333333-0000-0000-0000-000000000001', 'notebook', 'Ana notebook', 'blue');
insert into chapters (id, source_id, name) values ('22222222-0000-0000-0000-000000000001', '11111111-0000-0000-0000-000000000001', 'One');
insert into notes (id, body, source_id, chapter_id, page) values
  ('44444444-0000-0000-0000-000000000001', 'Hello', '11111111-0000-0000-0000-000000000001', '22222222-0000-0000-0000-000000000001', 5);
select is((select count(*) from notes), 1::bigint, 'owner sees the note');

-- The rules of a note
select lives_ok($$insert into notes (title, source_id, page) values ('Only on paper', '33333333-0000-0000-0000-000000000001', 3)$$, 'a notebook holds notes like any other source');
select lives_ok($$insert into notes (kind, body, source_id) values ('text', repeat('Long passage. ', 200), '11111111-0000-0000-0000-000000000001')$$, 'a long plain passage is a note');
select throws_ok($$insert into notes (kind, body, source_id) values ('other', 'x', '11111111-0000-0000-0000-000000000001')$$, '23514', null, 'an unknown kind is refused');
select throws_ok($$insert into notes (body) values ('Nowhere')$$, '23502', null, 'a note needs a source');
select throws_ok($$insert into notes (body, source_id) values (' ', '11111111-0000-0000-0000-000000000001')$$, '23514', null, 'a note needs a title or text');
select throws_ok($$insert into notes (body, source_id, page, seconds) values ('x', '11111111-0000-0000-0000-000000000001', 5, 60)$$, '23514', null, 'a note has a page or a time, not both');
select throws_ok($$insert into notes (body, source_id, chapter_id) values ('x', '11111111-0000-0000-0000-000000000002', '22222222-0000-0000-0000-000000000001')$$, '23503', null, 'a chapter must belong to the same book');
select throws_ok($$insert into sources (type, title, url) values ('video', 'x', 'javascript:alert(1)')$$, '23514', null, 'only web links are accepted');
select throws_ok($$insert into sources (type, title) values ('notebook', 'x')$$, '23514', null, 'a notebook needs a color');
select throws_ok($$delete from sources where id = '11111111-0000-0000-0000-000000000001'$$, '23503', null, 'a book with notes is not deleted by accident');

-- Someone else
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}';
select is((select (select count(*) from sources) + (select count(*) from chapters) + (select count(*) from notes)), 0::bigint, 'another user sees nothing');
select is_empty($$update notes set body = 'changed' returning id$$, 'another user changes nothing');
select is_empty($$delete from notes returning id$$, 'another user deletes nothing');
select throws_ok($$insert into notes (body, source_id) values ('x', '11111111-0000-0000-0000-000000000001')$$, '23503', null, 'another user cannot attach to a foreign book');
select throws_ok($$insert into chapters (source_id, name) values ('11111111-0000-0000-0000-000000000001', 'x')$$, '23503', null, 'another user cannot add a chapter to a foreign book');
select throws_ok($$insert into sources (user_id, type, title) values ('aaaaaaaa-0000-0000-0000-000000000001', 'book', 'x')$$, '42501', null, 'another user cannot write in my name');
insert into sources (id, type, title) values ('55555555-0000-0000-0000-000000000001', 'book', 'Bo book');
select throws_ok($$update sources set user_id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, '42501', null, 'a row cannot be handed to another user');

-- Not signed in
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select * from notes$$, '42501', null, 'visitors cannot read notes');
select throws_ok($$insert into sources (type, title) values ('book', 'x')$$, '42501', null, 'visitors cannot write');

-- Removing an account removes its data and nobody else's
reset role;
select lives_ok($$delete from auth.users where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$, 'an account can be deleted');
select is((select count(*) from notes where user_id = 'aaaaaaaa-0000-0000-0000-000000000001') + (select count(*) from sources where id = '55555555-0000-0000-0000-000000000001'), 1::bigint, 'only that account''s data is gone');

select * from finish();
rollback;
