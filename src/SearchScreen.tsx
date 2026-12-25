import { useEffect, useMemo, useRef } from 'react';
import { countNotes } from './library';
import { isReturning } from './route';
import { buildIndex, search, words } from './search';
import { BackButton, CROSS, Empty, Icon, NoteRow, Screen, type Shared, SourceRow } from './ui';

export type Query = { text: string; type: string };
const TYPES = [['all', 'All'], ['book', 'Books'], ['video', 'Videos'], ['notebook', 'Notebooks']];
const LIMIT = 100; // a single letter can match thousands of notes, and drawing them all would block typing

export function SearchScreen({ library, query, setQuery, star }: Shared & { query: Query; setQuery: (q: Query) => void }) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!isReturning()) input.current!.focus(); }, []);

  const index = useMemo(() => buildIndex(library), [library]);
  const ws = words(query.text);
  const { sources, notes: found } = search(index, ws, query.type);
  const notes = ws.length ? found : found.filter((n) => n.kind !== 'text'); // plain passages show up only when looked for
  const shown = notes.slice(0, ws.length ? LIMIT : 8);
  const chapterOf = new Map(library.chapters.map((c) => [c.id, c]));
  const sourceOf = new Map(library.sources.map((s) => [s.id, s]));

  function change(q: Partial<Query>) {
    setQuery({ ...query, ...q });
    document.querySelector('main')!.scrollTop = 0;
  }

  return (
    <Screen
      bar={
        <>
          <div className="bar">
            <BackButton />
            <input ref={input} type="search" enterKeyHint="search" autoComplete="off" placeholder="Word, book, author…" aria-label="Search all notes"
              value={query.text} onChange={(e) => change({ text: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
            <button className="ib" aria-label="Clear search" onClick={() => { change({ text: '' }); input.current!.focus(); }}><Icon d={CROSS} /></button>
          </div>
          <div className="chips">
            {TYPES.map(([type, title]) => <button key={type} aria-pressed={query.type === type} onClick={() => change({ type })}>{title}</button>)}
          </div>
        </>
      }
    >
      {sources.length > 0 && <h2 className="sub">On your shelf</h2>}
      {sources.map((s) => <SourceRow key={s.id} source={s} ws={ws} count={countNotes(library.notes.filter((n) => n.source_id === s.id).length)} />)}
      {notes.length > 0 && <h2 className="sub">{ws.length ? countNotes(notes.length) : 'Recently added'}</h2>}
      {shown.map((n) => <NoteRow key={n.id} note={n} source={sourceOf.get(n.source_id)!} chapter={chapterOf.get(n.chapter_id ?? '')} ws={ws} onStar={star} />)}
      {ws.length > 0 && notes.length > LIMIT && <p className="more">These are the first {LIMIT}. Add a word to narrow it down.</p>}
      {!sources.length && !found.length && (ws.length
        ? <Empty title="No matching notes" text={query.type === 'all' ? 'Try a shorter word, a title or an author.' : 'You searched one group only. Try “All”.'} />
        : <Empty title="No notes yet" text="Once you add one, you will find it here." />)}
    </Screen>
  );
}
