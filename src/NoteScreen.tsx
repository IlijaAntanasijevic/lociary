import { type Note, type Source, deleteNote } from './library';
import { plain, rich } from './richtext';
import { back } from './route';
import { clock, isYouTube, link, openAt } from './time';
import { Bar, KINDS, NoText, Screen, type Shared, SourceCover, Star, placeOf } from './ui';

export function NoteScreen({ note: n, source: s, library, update, toast, ask, star }: Shared & { note: Note; source: Source }) {
  const url = openAt(s.url, n.seconds), edit = `#edit-${n.id}`;
  const chapter = library.chapters.find((c) => c.id === n.chapter_id);
  const oneLineQuote = n.kind === 'quote' && !n.body.includes('\n') && !n.body.startsWith('- ');

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${plain(n.body, '\n')}\n${[s.title, s.author, placeOf(n)].filter(Boolean).join(', ')}`);
      toast('Copied');
    } catch {
      toast('Copying failed. Select the text by hand.');
    }
  }

  async function remove() {
    try {
      await deleteNote(n.id);
    } catch {
      return toast('Not deleted. Check your connection and try again.', 6000);
    }
    back();
    update((l) => ({ ...l, notes: l.notes.filter((x) => x.id !== n.id) }));
    toast('Note deleted');
  }

  return (
    <Screen bar={<Bar title="Note"><Star note={n} onStar={star} /><a className="tb" href={edit}>Edit</a></Bar>}>
      <article className="read">
        <span className="kind">{KINDS.find(([k]) => k === n.kind)![1]}</span>
        {n.title && <h1>{n.title}</h1>}
        {n.body ? <blockquote className="rich">{rich(oneLineQuote ? `“${n.body}”` : n.body)}</blockquote> : (
          <>
            <NoText source={s} />
            <p className="paper">{s.type === 'notebook' && n.page ? `The full note is on paper: ${s.title}, page ${n.page}.` : 'Only the place is saved, without text.'}</p>
            <a className="b p" href={edit}>Type it up</a>
          </>
        )}
      </article>
      <section className="where">
        <h2>Where it’s from</h2>
        <a className="src" href={`#source-${s.id}`}>
          <span className="mini"><SourceCover source={s} /></span>
          <span>
            <b>{s.title}</b>
            {s.author && <small>{s.author}</small>}
            <span className="big">{s.type === 'video' ? (n.seconds != null ? `At ${clock(n.seconds)}` : 'No time saved') : n.page ? `Page ${n.page}` : 'No page saved'}</span>
            {chapter && <small>{chapter.name}</small>}
          </span>
        </a>
        {url && (
          <a className="b" href={url} target="_blank" rel="noopener noreferrer">
            {isYouTube(link(url)!) && n.seconds != null ? `Open video at ${clock(n.seconds)}` : 'Open link'}
          </a>
        )}
      </section>
      <div className="acts">
        {n.body && <button className="b" onClick={copy}>Copy text and source</button>}
        <button className="b d" onClick={() => ask({ title: 'Delete this note?', text: 'It is removed from the app only. This can’t be undone.', yes: 'Delete', no: 'Keep', onYes: remove })}>Delete note</button>
      </div>
    </Screen>
  );
}
