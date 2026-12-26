import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { coverUrl } from './books';
import { type Chapter, type Library, type Note, type Source, pagesOf } from './library';
import { plain, rich } from './richtext';
import { back, hasMoved, saveScroll, startScroll } from './route';
import { cut, has, pieces } from './search';
import { clock } from './time';

export const COLORS: Record<string, string> = { blue: '#2f56c9', black: '#2a2d38', green: '#1f7a50', yellow: '#d99a12', purple: '#7460b8' };
const COVERS = ['#1d5e6b', '#7a3558', '#2f4a8f', '#4b6b2f', '#8a5a1c', '#554a8c'];
export const KINDS = [['quote', 'Quote'], ['text', 'Text'], ['thought', 'My thought']] as const;
export const GROUPS = [['book', 'Books'], ['video', 'Videos and posts'], ['notebook', 'Notebooks']] as const;

// What every screen gets from App.
export type Question = { title: string; text: string; yes: string; no: string; onYes: () => void };
export type Shared = {
  userId: string;
  library: Library;
  update: (change: (l: Library) => Library) => void;
  toast: (text: string, ms?: number) => void;
  ask: (q: Question) => void;
  star: (n: Note) => void;
};

export const Icon = ({ d }: { d: string }) => <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
export const CROSS = 'M6 6l12 12M18 6L6 18';
export const BIN = 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13';
export const FIND = 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L20 20';
export const PLUS = 'M12 5v14M5 12h14';
export const BackButton = () => <button className="ib" onClick={back} aria-label="Back"><Icon d="M15 5l-7 7 7 7" /></button>;

export const Bar = ({ title, ink, children }: { title: string; ink?: boolean; children?: ReactNode }) => (
  <div className={ink ? 'bar ink' : 'bar'}><BackButton /><h1 tabIndex={-1}>{title}</h1>{children}</div>
);

// One screen: keeps its place when you come back, and tells a screen reader where you are.
export function Screen({ bar, children }: { bar?: ReactNode; children: ReactNode }) {
  const main = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    main.current!.scrollTop = startScroll();
    if (hasMoved()) main.current!.parentElement!.querySelector('h1')?.focus({ preventScroll: true });
  }, []);
  return <>{bar}<main ref={main} onScroll={(e) => saveScroll(e.currentTarget.scrollTop)}>{children}</main></>;
}

export const Empty = ({ title, text, children }: { title: string; text: string; children?: ReactNode }) => (
  <div className="empty"><b>{title}</b><p>{text}</p>{children}</div>
);

export const Gone = () => (
  <Screen bar={<Bar title="Not found" />}>
    <Empty title="This no longer exists" text="It may have been deleted."><a className="b p" href="#">Back to shelf</a></Empty>
  </Screen>
);

export function Ask({ q, onClose }: { q: Question; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!dialog.current!.open) dialog.current!.showModal(); }, []);
  return (
    <dialog ref={dialog} aria-labelledby="ask" onClose={onClose}>
      <h2 id="ask">{q.title}</h2>
      <p>{q.text}</p>
      <div>
        <button className="b" autoFocus onClick={onClose}>{q.no}</button>
        <button className="b d" onClick={() => { onClose(); q.onYes(); }}>{q.yes}</button>
      </div>
    </dialog>
  );
}

export const Paint = ({ s, ws }: { s: string; ws: string[] }) =>
  ws.length ? pieces(s, ws).map(({ t, hit }, k) => (hit ? <mark key={k}>{t}</mark> : t)) : s;

// An iPhone loads a cover again whenever a screen creates a new picture for it, so a loaded picture moves from screen to screen.
const photos = new Map<number, HTMLImageElement>();
function photoOf(id: number) {
  const kept = photos.get(id);
  if (kept && !kept.isConnected) return kept;
  const img = Object.assign(new Image(), { alt: '', loading: 'lazy', referrerPolicy: 'no-referrer', src: coverUrl(id) });
  img.onload = () => photos.set(id, img);
  img.onerror = () => img.remove();
  return img;
}

export function SourceCover({ source: s }: { source: Pick<Source, 'id' | 'type' | 'title' | 'author' | 'color' | 'cover_id'> }) {
  const book = useRef<HTMLSpanElement>(null);
  // The photo lies over the drawn cover, which stays when the photo does not load.
  useLayoutEffect(() => {
    if (!s.cover_id || !book.current) return;
    const img = photoOf(s.cover_id);
    book.current.append(img);
    return () => img.remove();
  }, [s.cover_id]);

  if (s.type === 'video')
    return (
      <span className="vid">
        <b>{s.title}</b>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" /></svg>
      </span>
    );
  if (s.type === 'notebook') return <span className="nb" style={{ background: COLORS[s.color!] }}><b>{s.title}</b></span>;
  return (
    <span className="book" ref={book} style={{ background: COVERS[parseInt(s.id.slice(-6), 16) % COVERS.length] }}>
      <b>{s.title}</b>
      <i>{s.author}</i>
    </span>
  );
}

export const SourceRow = ({ source: s, count, ws = [] }: { source: Source; count: string; ws?: string[] }) => (
  <a className="src" href={`#source-${s.id}`}>
    <span className="mini"><SourceCover source={s} /></span>
    <span><b><Paint s={s.title} ws={ws} /></b><small>{s.author && <><Paint s={s.author} ws={ws} />, </>}{count}</small></span>
  </a>
);

export const placeOf = (n: Note) => (n.page ? `p. ${pagesOf(n)}` : n.seconds != null ? clock(n.seconds) : '');

export const NoText = ({ source }: { source: Source }) => (
  <span className="only">{source.type === 'notebook' ? 'Only on paper' : 'No text yet'}</span>
);

export const StarIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z" /></svg>;
export const Star = ({ note: n, onStar }: { note: Note; onStar: (n: Note) => void }) => (
  <button className="st" aria-pressed={n.starred} aria-label="Star this note" onClick={() => onStar(n)}><StarIcon /></button>
);

// Inside a source the row starts with the page or time; elsewhere it says which source the note is from.
type RowProps = { note: Note; source: Source; onStar: (n: Note) => void; ws?: string[]; chapter?: Chapter; inSource?: boolean; whole?: boolean; part?: number };
export function NoteRow({ note: n, source: s, onStar, ws = [], chapter, inSource, whole, part }: RowProps) {
  const place = placeOf(n);
  const byChapter = chapter && ws.some((w) => has(chapter.name, [w])); // says why the note was found
  return (
    <div className="note" data-part={part}>
      <a href={`#note-${n.id}`}>
        {inSource && <span className="loc">{place || '–'}</span>}
        <span>
          {n.title && <b><Paint s={n.title} ws={ws} /></b>}
          {!n.body ? <><NoText source={s} /><br /></>
            : whole ? <div className="rich">{rich(n.body, (t, k) => <Paint key={k} s={t} ws={ws} />)}</div>
            : <p><Paint s={cut(plain(n.body), ws)} ws={ws} /></p>}
          <small>
            {inSource ? n.kind === 'thought' && 'My thought' : (
              <>
                <Paint s={[s.title, s.author].filter(Boolean).join(', ')} ws={ws} />{place && `, ${place}`}
                {byChapter && <><br /><Paint s={chapter.name} ws={ws} /></>}
              </>
            )}
          </small>
        </span>
      </a>
      <Star note={n} onStar={onStar} />
    </div>
  );
}
