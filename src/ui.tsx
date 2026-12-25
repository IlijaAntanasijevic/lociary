import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { type Library, type Note, type Source, countNotes } from './library';
import { plain } from './richtext';
import { back, hasMoved, saveScroll, startScroll } from './route';
import { cut, pieces } from './search';
import { clock } from './time';

export const COLORS: Record<string, string> = { blue: '#2f56c9', black: '#2a2d38', green: '#1f7a50', yellow: '#d99a12', purple: '#7460b8' };
const COVERS = ['#1d5e6b', '#7a3558', '#2f4a8f', '#4b6b2f', '#8a5a1c', '#554a8c'];
export const GROUPS = [['book', 'Books'], ['video', 'Videos and posts'], ['notebook', 'Notebooks']] as const;

// What every screen gets from App.
export type Question = { title: string; text: string; yes: string; no: string; onYes: () => void };
export type Shared = {
  userId: string;
  library: Library;
  update: (change: (l: Library) => Library) => void;
  toast: (text: string, ms?: number) => void;
  ask: (q: Question) => void;
};

export const Icon = ({ d }: { d: string }) => <svg className="i" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
export const CROSS = 'M6 6l12 12M18 6L6 18';
export const FIND = 'M10.5 17a6.5 6.5 0 100-13 6.5 6.5 0 000 13zM15.5 15.5L20 20';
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

export function SourceCover({ source: s }: { source: Source }) {
  if (s.type === 'video')
    return (
      <span className="vid">
        <b>{s.title}</b>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" /></svg>
      </span>
    );
  if (s.type === 'notebook') return <span className="nb" style={{ background: COLORS[s.color!] }}><b>{s.title}</b></span>;
  return (
    <span className="book" style={{ background: COVERS[parseInt(s.id.slice(-6), 16) % COVERS.length] }}>
      <b>{s.title}</b>
      <i>{s.author}</i>
    </span>
  );
}

export const SourceRow = ({ source: s, count, ws }: { source: Source; count: number; ws: string[] }) => (
  <a className="src" href={`#source-${s.id}`}>
    <span className="mini"><SourceCover source={s} /></span>
    <span><b><Paint s={s.title} ws={ws} /></b><small>{s.author && <><Paint s={s.author} ws={ws} />, </>}{countNotes(count)}</small></span>
  </a>
);

export const placeOf = (n: Note) => (n.page ? `p. ${n.page}` : n.seconds != null ? clock(n.seconds) : '');

export const NoText = ({ source }: { source: Source }) => (
  <span className="only">{source.type === 'notebook' ? 'Only on paper' : 'No text yet'}</span>
);

// Inside a source the row starts with the page or time; elsewhere it says which source the note is from.
export function NoteRow({ note: n, source: s, ws = [], inSource }: { note: Note; source: Source; ws?: string[]; inSource?: boolean }) {
  const place = placeOf(n);
  return (
    <div className="note">
      <a href={`#note-${n.id}`}>
        {inSource && <span className="loc">{place || '–'}</span>}
        <span>
          {n.title && <b><Paint s={n.title} ws={ws} /></b>}
          {n.body ? <p><Paint s={cut(plain(n.body), ws)} ws={ws} /></p> : <><NoText source={s} /><br /></>}
          <small>
            {inSource ? n.kind === 'thought' && 'My thought' : <><Paint s={[s.title, s.author].filter(Boolean).join(', ')} ws={ws} />{place && `, ${place}`}</>}
          </small>
        </span>
      </a>
    </div>
  );
}
