import { type ReactNode, useCallback, useEffect, useState } from 'react';
import { type Library, type Source, countNotes, loadLibrary } from './library';
import { supabase } from './supabase';

const NOTEBOOK: Record<string, string> = { blue: '#2f56c9', black: '#2a2d38', green: '#1f7a50', yellow: '#d99a12', purple: '#7460b8' };
const COVERS = ['#1d5e6b', '#7a3558', '#2f4a8f', '#4b6b2f', '#8a5a1c', '#554a8c'];

function SourceCover({ source: s }: { source: Source }) {
  if (s.type === 'video')
    return (
      <span className="vid">
        <b>{s.title}</b>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z" /></svg>
      </span>
    );
  if (s.type === 'notebook') return <span className="nb" style={{ background: NOTEBOOK[s.color!] }}><b>{s.title}</b></span>;
  return (
    <span className="book" style={{ background: COVERS[parseInt(s.id.slice(-6), 16) % COVERS.length] }}>
      <b>{s.title}</b>
      <i>{s.author}</i>
    </span>
  );
}

function Row({ title, width, items }: { title: string; width: number; items: { id: string; cover: ReactNode; caption: string }[] }) {
  if (!items.length) return null;
  return (
    <section>
      <div className="row"><h2>{title}</h2></div>
      <ul className="shelf">
        {items.map((i) => <li key={i.id} style={{ width }}>{i.cover}<span className="cap">{i.caption}</span></li>)}
      </ul>
    </section>
  );
}

export function Shelf() {
  const [library, setLibrary] = useState<Library>();
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    loadLibrary().then(setLibrary, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const sourceRow = (type: string) =>
    library!.sources.filter((s) => s.type === type).map((s) => ({
      id: s.id,
      cover: <SourceCover source={s} />,
      caption: type === 'video' ? s.author : countNotes(library!.notes.filter((n) => n.source_id === s.id).length),
    }));

  return (
    <main>
      <header className="top"><h1>LOCIARY</h1></header>
      {failed ? (
        <div className="empty" role="alert">
          <b>Your notes did not load</b>
          <p>Check your connection and try again.</p>
          <button className="b p" onClick={load}>Try again</button>
        </div>
      ) : !library ? (
        <p className="empty" role="status">Loading your shelf…</p>
      ) : library.sources.length === 0 ? (
        <div className="empty">
          <b>Your shelf is empty</b>
          <p>Your books, videos and notebooks will appear here.</p>
        </div>
      ) : (
        <>
          <Row title="Books" width={100} items={sourceRow('book')} />
          <Row title="Videos and posts" width={208} items={sourceRow('video')} />
          <Row title="Notebooks" width={124} items={sourceRow('notebook')} />
        </>
      )}
      <div className="foot"><button onClick={() => supabase.auth.signOut({ scope: 'local' })}>Sign out</button></div>
    </main>
  );
}
