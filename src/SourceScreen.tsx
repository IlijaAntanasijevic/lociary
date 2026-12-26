import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type PageMap, groupNotes, pageMap, partOf } from './grouping';
import { type Note, type Source, byPosition, countNotes, countStarred } from './library';
import { plain } from './richtext';
import { isReturning } from './route';
import { has, words } from './search';
import { Bar, Empty, NoteRow, Screen, type Shared, SourceCover, StarIcon } from './ui';

const TYPES: Record<string, string> = { book: 'Book', video: 'Video', notebook: 'Notebook' };

// Kept while the app is open: coming back from a note finds the same filter, and Read stays on from book to book.
let kept = { source: '', text: '', starred: false };
let reading = false;

export function SourceScreen({ library, source: s, star }: Shared & { source: Source }) {
  const all = library.notes.filter((n) => n.source_id === s.id).sort(byPosition);
  const [filter, setFilter] = useState(() => (isReturning() && kept.source === s.id ? kept : { source: s.id, text: '', starred: false }));
  const [read, setRead] = useState(reading);
  const tools = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const large = all.length > 6;
  const ws = large ? words(filter.text) : [];
  const starred = large && filter.starred;
  const shown = all.filter((n) => (!starred || n.starred) && (!ws.length || has(`${n.title} ${plain(n.body)}`, ws)));
  const map = pageMap(s, all);
  const chapters = library.chapters.filter((c) => c.source_id === s.id);
  const groups = groupNotes(s, chapters, shown, all);

  // On a phone the search and the map stay on top, so jumping to a note has to stop below them.
  useLayoutEffect(() => { list.current?.style.setProperty('--th', `${tools.current?.offsetHeight ?? 0}px`); });

  function change(part: Partial<typeof kept>) {
    setFilter((kept = { ...filter, ...part }));
    if (list.current && list.current.getBoundingClientRect().top < topOf(list.current)) list.current.scrollIntoView();
  }

  function jump(part: number) {
    const row = list.current!.querySelector(`[data-part="${part}"]`)!, head = row.previousElementSibling;
    (head?.matches('.grp') ? head : row).scrollIntoView();
  }

  return (
    <Screen bar={<Bar title={TYPES[s.type]!} ink>{s.type !== 'video' && all.length > 0 && <a className="tb" href={`#export-${s.id}`}>Export</a>}<a className="tb" href={`#edit-${s.id}`}>Edit</a></Bar>}>
      <div className="hero ink">
        <SourceCover source={s} />
        <div><h1>{s.title}</h1><p>{s.author && <>{s.author}<br /></>}{countStarred(all)}</p></div>
      </div>
      <div className="cols">
        {large && (
          <div className="tools" ref={tools}>
            <div>
              <input type="search" enterKeyHint="search" autoComplete="off" placeholder="Search here" aria-label={`Search in: ${s.title}`}
                value={filter.text} onChange={(e) => change({ text: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
              <button className="st" aria-pressed={filter.starred} aria-label="Starred only" onClick={() => change({ starred: !filter.starred })}><StarIcon /></button>
              <div className="tgl">
                {[false, true].map((on) => <button key={String(on)} aria-pressed={read === on} onClick={() => setRead((reading = on))}>{on ? 'Read' : 'Skim'}</button>)}
              </div>
            </div>
            {map && <MapStrip map={map} notes={shown} onJump={jump} />}
            {chapters.length > 0 && (
              <nav className="chaps" aria-label="Chapters">
                {groups.map((g, i) => <button key={g.title} onClick={() => list.current!.children[i]!.scrollIntoView()}><b>{g.title}</b><small>{g.pages}</small></button>)}
              </nav>
            )}
          </div>
        )}
        <div className="list" ref={list}>
          {groups.map((g) => (
            <section key={g.title}>
              {g.title && <h2 className="grp">{g.title}<small>{g.pages && `${g.pages}, `}{countNotes(g.notes.length)}</small></h2>}
              {g.notes.map((n) => <NoteRow key={n.id} note={n} source={s} ws={ws} onStar={star} inSource whole={large && read} part={map ? partOf(n, map) : undefined} />)}
            </section>
          ))}
        </div>
        {!all.length ? <Empty title="No notes" text="Add the first one with the button in the corner." />
          : !shown.length && (ws.length
            ? <Empty title="Not found here" text="Try a shorter word, or search all notes from the shelf." />
            : <Empty title="No starred notes here" text="Tap the star next to a note to keep it within reach." />)}
      </div>
    </Screen>
  );
}

// Where a row stops when it is scrolled to: the top of the screen, or below the search and the map.
const topOf = (row: Element) => row.closest('main')!.getBoundingClientRect().top + parseFloat(getComputedStyle(row).scrollMarginTop);

// The book seen from the side: a line for every note, thicker when starred. Marks the part being read.
function MapStrip({ map, notes, onJump }: { map: PageMap; notes: Note[]; onJump: (part: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(0);

  useEffect(() => {
    const main = box.current!.closest('main')!;
    const spot = () => {
      const rows = main.querySelectorAll<HTMLElement>('.note'), line = rows[0] ? topOf(rows[0]) + 64 : 0;
      let part = 0;
      for (const row of rows) {
        if (part && row.getBoundingClientRect().top > line) break;
        part = Number(row.dataset.part);
      }
      setNow(part);
    };
    spot();
    main.addEventListener('scroll', spot, { passive: true });
    return () => main.removeEventListener('scroll', spot);
  }, [notes.length]);

  return (
    <div className="map" ref={box}>
      {Array.from({ length: map.count }, (_, i) => {
        const from = i * map.step + 1, inside = notes.filter((n) => partOf(n, map) === i + 1);
        return (
          <button key={from} disabled={!inside.length} aria-current={now === i + 1} aria-label={`Pages ${from} to ${from + map.step - 1}, ${countNotes(inside.length)}`} onClick={() => onJump(i + 1)}>
            <span>{inside.map((n) => <i key={n.id} className={n.starred ? 's' : undefined} style={{ left: `${((n.page! - from) / map.step) * 100}%` }} />)}</span>
            {from}
          </button>
        );
      })}
    </div>
  );
}
