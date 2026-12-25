import { type Source, byPosition, countNotes } from './library';
import { Bar, Empty, NoteRow, Screen, type Shared, SourceCover } from './ui';

const TYPES: Record<string, string> = { book: 'Book', video: 'Video', notebook: 'Notebook' };

export function SourceScreen({ library, source: s }: Shared & { source: Source }) {
  const notes = library.notes.filter((n) => n.source_id === s.id).sort(byPosition);
  return (
    <Screen bar={<Bar title={TYPES[s.type]!} ink />}>
      <div className="hero ink">
        <SourceCover source={s} />
        <div><h1>{s.title}</h1><p>{s.author && <>{s.author}<br /></>}{countNotes(notes.length)}</p></div>
      </div>
      {notes.map((n) => <NoteRow key={n.id} note={n} source={s} inSource />)}
      {!notes.length && <Empty title="No notes" text="Add the first one with the button in the corner." />}
    </Screen>
  );
}
