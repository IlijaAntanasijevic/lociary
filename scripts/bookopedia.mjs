// One-time import from Bookopedia. Reads a copy of its database and prints SQL; it never writes anywhere itself.
//   node scripts/bookopedia.mjs import/BookopediaModel.sqlite you@example.com > import/notes.sql
// Rows keep their Bookopedia ids, so running the SQL again adds only what is new and changes nothing else.
// The copy and the SQL hold real notes: keep both in import/, which git ignores.
import { pathToFileURL } from 'node:url';

const escape = (s) => s.replace(/[\\*]/g, '\\$&');

// Bookopedia marks *bold* with single stars, which here would mean italic. A star without a pair is a plain star.
export function toMarkdown(text) {
  return text
    .replace(/\r\n?|\u2028|\u2029/g, '\n')
    .replace(/[\x00-\x08\x0b-\x1f\ufeff\ufffc]/g, '')
    .split('\n')
    .map((l) => {
      const [, dash, rest] = l.trim().match(/^(-\s+)?(.*)$/);
      return (dash ? '- ' : '') + rest.split(/\*([^*\s](?:[^*]*[^*\s])?)\*/).map((t, i) => (i % 2 ? `**${escape(t)}**` : escape(t))).join('');
    })
    .join('\n')
    .trim();
}

// "25-26" or "215,219,221": a note has one page here, so the first is kept as its place and all of them in the text.
export function place(pages) {
  const all = (pages ?? '').trim(), page = Number(all.match(/\d+/)?.[0]) || null;
  return { page, more: page && !/^\d+$/.test(all) ? `Pages ${all.replace(/\s*-\s*/g, '–').replace(/\s*,\s*/g, ', ')}` : '' };
}

export function toNote({ id, source, kind, text, pages, starred, added }) {
  const { page, more } = place(pages);
  return {
    id: id.toLowerCase(), source_id: source.toLowerCase(), kind, body: [toMarkdown(text), more].filter(Boolean).join('\n\n'),
    page, starred: !!starred, created_at: new Date((added + 978307200) * 1000).toISOString(), // Apple counts time from 2001
  };
}

async function coverOf(isbn) {
  if (!isbn) return null;
  const answer = await fetch(`https://openlibrary.org/search.json?q=isbn:${isbn}&fields=cover_i&limit=1`, { signal: AbortSignal.timeout(15000) }).catch(() => null);
  return answer?.ok ? (await answer.json()).docs[0]?.cover_i ?? null : null;
}

async function main(file, email) {
  if (!file || !/^[^\s'@]+@[^\s'@]+$/.test(email ?? '')) throw new Error('Usage: node scripts/bookopedia.mjs <copy of the database> <account email>');
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(file, { readOnly: true }), all = (sql) => db.prepare(sql).all();

  const sources = await Promise.all(all(`
    select b.ZID id, b.ZTITLE title, b.ZSUBTITLE subtitle, b.ZISBN isbn, b.ZADDEDDATE added, group_concat(a.ZNAME, ', ') author
    from ZBOOK b left join ZBOOKSAUTHORS x on x.ZBOOK = b.Z_PK left join ZAUTHOR a on a.Z_PK = x.ZAUTHOR group by b.Z_PK`).map(async (b) => ({
    id: b.id.toLowerCase(), title: b.subtitle ? `${b.title} (${b.subtitle})` : b.title, author: b.author ?? '',
    cover_id: await coverOf(b.isbn), created_at: new Date((b.added + 978307200) * 1000).toISOString(),
  })));
  const notes = [
    ...all(`select n.ZID id, b.ZID source, 'text' kind, n.ZCONTENT text, n.ZASSOCIATEDPAGES pages, n.ZISFAVORITE starred, n.ZADDEDDATE added
      from ZNOTE n join ZBOOKSNOTES x on x.ZNOTE = n.Z_PK join ZBOOK b on b.Z_PK = x.ZBOOK`),
    ...all(`select q.ZID id, b.ZID source, 'quote' kind, q.ZQUOTE text, cast(q.ZPAGE as text) pages, q.ZISFAVORITE starred, q.ZADDEDDATE added
      from ZQUOTE q join ZBOOK b on b.Z_PK = q.ZBOOK`),
  ].map(toNote);

  const [{ total }] = all('select (select count(*) from ZNOTE) + (select count(*) from ZQUOTE) total');
  if (notes.length !== total || new Set(notes.map((n) => n.id)).size !== total) throw new Error(`Bookopedia has ${total} notes, but ${notes.length} were read`);
  console.error(`${sources.length} books, ${notes.length} notes, ${notes.filter((n) => n.starred).length} starred, ${notes.filter((n) => !n.page).length} without a page, ${sources.filter((s) => !s.cover_id).length} books without a cover`);

  const json = (rows) => {
    const text = JSON.stringify(rows);
    if (text.includes('$rows$')) throw new Error('A note contains the text that marks the end of the data');
    return `$rows$${text}$rows$::jsonb`;
  };
  console.log(`begin;
create temp table owner on commit drop as select id from auth.users where email = '${email}';
do $$ begin if (select count(*) from owner) <> 1 then raise exception 'There is no such account'; end if; end $$;
insert into public.sources (id, user_id, type, title, author, cover_id, created_at)
  select r.id, owner.id, 'book', r.title, r.author, r.cover_id, r.created_at
  from owner, jsonb_to_recordset(${json(sources)}) as r(id uuid, title text, author text, cover_id int, created_at timestamptz)
  on conflict (id) do nothing;
insert into public.notes (id, user_id, source_id, kind, body, page, starred, created_at)
  select r.id, owner.id, r.source_id, r.kind, r.body, r.page, r.starred, r.created_at
  from owner, jsonb_to_recordset(${json(notes)}) as r(id uuid, source_id uuid, kind text, body text, page int, starred boolean, created_at timestamptz)
  on conflict (id) do nothing;
commit;`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main(process.argv[2], process.argv[3]);
