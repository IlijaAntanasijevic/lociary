-- Local database only: a test account and made-up notes. Never load this into the online project.
-- Sign in locally with demo@lociary.test and the password below.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
values ('00000000-0000-0000-0000-000000000000', 'dddddddd-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'demo@lociary.test',
  extensions.crypt('local-demo-only', extensions.gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');
insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), 'dddddddd-0000-0000-0000-000000000001', 'dddddddd-0000-0000-0000-000000000001', 'email',
  '{"sub":"dddddddd-0000-0000-0000-000000000001","email":"demo@lociary.test"}', now(), now(), now());

set request.jwt.claims = '{"sub":"dddddddd-0000-0000-0000-000000000001"}';
insert into public.sources (id, type, title, author, color) values
  ('00000000-0000-4000-8000-000000000001', 'book', 'The Moving Mind', 'Nina Valter', null),
  ('00000000-0000-4000-8000-000000000002', 'book', 'Quiet Mornings', 'Lena Vidor', null),
  ('00000000-0000-4000-8000-000000000003', 'book', 'The Student and the Café', 'Paul Ristan', null),
  ('00000000-0000-4000-8000-000000000004', 'video', 'Sleep and memory, lecture three', 'The Sleep Lab Hour', null),
  ('00000000-0000-4000-8000-000000000005', 'notebook', 'Blue notebook', '', 'blue'),
  ('00000000-0000-4000-8000-000000000006', 'notebook', 'Lectures', '', 'green');
insert into public.chapters (id, source_id, name) values
  ('00000000-0000-4000-8000-000000000011', '00000000-0000-4000-8000-000000000001', '1. The seated mind');
insert into public.notes (kind, title, body, starred, source_id, chapter_id, page, seconds) values
  ('quote', '', 'Walking is the oldest way of thinking.', true, '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000011', 17, null),
  ('quote', '', 'The first step is always awkward. The tenth goes unnoticed.', false, '00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000011', 23, null),
  ('quote', 'Habits start with a place', 'Small habits are remembered by **place**, not by decision.', false, '00000000-0000-4000-8000-000000000002', null, 84, null),
  ('thought', 'Sleep settles what we learned', 'Go over it again in the morning, briefly.', false, '00000000-0000-4000-8000-000000000004', null, null, 760),
  ('thought', 'Try: reading before coffee', 'Ten pages before coffee, two weeks in a row.', false, '00000000-0000-4000-8000-000000000005', null, 9, null),
  ('quote', 'Why students write by hand', '', false, '00000000-0000-4000-8000-000000000006', null, 12, null);

-- A heavily underlined book, to check that 300 notes stay clear and fast.
insert into public.sources (id, type, title, author) values
  ('00000000-0000-4000-8000-000000000007', 'book', 'The Long Walk Home', 'Ada Fennimore');
insert into public.notes (kind, title, body, starred, source_id, page)
select (array['quote', 'text', 'thought'])[1 + n % 3],
  case when n % 5 = 0 then 'Made-up heading ' || n else '' end,
  case when n % 10 = 0 then repeat('This is a made-up explanation that goes on for a while, the way a real book does. ', 9) || E'\n\n- **first** point\n- second point'
    else 'Made-up note number ' || n || ' about walking, rest and attention.' end,
  n % 17 = 0, '00000000-0000-4000-8000-000000000007', 1 + n * 13 / 10
from generate_series(1, 300) n;
