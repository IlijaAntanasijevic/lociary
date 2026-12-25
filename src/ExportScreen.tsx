import { useEffect, useRef } from 'react';
import { groupNotes } from './grouping';
import { type Source, byPosition, countStarred } from './library';
import { rich } from './richtext';
import { Bar, NoText, Screen, type Shared, placeOf } from './ui';

export function ExportScreen({ library, source: s, toast }: Shared & { source: Source }) {
  const doc = useRef<HTMLElement>(null);
  const all = library.notes.filter((n) => n.source_id === s.id).sort(byPosition);

  // The browser offers the page title as the name of the PDF.
  useEffect(() => {
    const before = document.title;
    document.title = s.title;
    return () => { document.title = before; };
  }, [s.title]);

  async function copy() {
    const { innerHTML, innerText } = doc.current!, as = (type: string, text: string) => new Blob([text], { type });
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': as('text/html', innerHTML), 'text/plain': as('text/plain', innerText) })]);
      toast('Document copied');
    } catch {
      try {
        await navigator.clipboard.writeText(innerText);
        toast('Copied as plain text');
      } catch {
        toast('Copying failed. Select the text by hand.');
      }
    }
  }

  return (
    <Screen bar={<Bar title="Export" />}>
      <div className="send">
        <button className="b p" onClick={() => window.print()}>Print or save as PDF</button>
        <button className="b" onClick={copy}>Copy document</button>
        <p className="hint">Paste the copy into Word, Google Docs or an email.</p>
      </div>
      <article className="doc" ref={doc}>
        <h1>{s.title}</h1>
        {s.author && <p>{s.author}</p>}
        <p>{countStarred(all)}</p>
        {groupNotes(s, library.chapters.filter((c) => c.source_id === s.id), all, all).map((g) => (
          <div key={g.title}>
            {g.title && <h2>{g.title}</h2>}
            {g.notes.map((n) => (
              <section key={n.id}>
                <p>{[placeOf(n), n.kind === 'thought' && 'My thought', n.starred && 'Starred'].filter(Boolean).join(', ')}</p>
                {n.title && <h3>{n.title}</h3>}
                {n.body ? <div className="rich">{rich(n.body)}</div> : <NoText source={s} />}
              </section>
            ))}
          </div>
        ))}
      </article>
    </Screen>
  );
}
