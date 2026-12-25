import { type InputHTMLAttributes, useEffect, useRef, useState } from 'react';
import { type Book, findBooks, fits } from './books';
import type { TablesInsert } from './database.types';
import type { Draft } from './drafts';
import type { Source } from './library';
import { same, words } from './search';
import { link } from './time';
import { COLORS, SourceCover } from './ui';

// What describes a book, video or notebook: the same fields when it is added with a note and when it is edited.
export type SourceText = Pick<Draft, 'sTitle' | 'sAuthor' | 'sUrl' | 'color' | 'cover'>;
export type SourceErrors = Partial<Record<keyof SourceText, string>>;

export function checkSource(v: SourceText, type: string, others: Source[], taken: string): SourceErrors {
  const e: SourceErrors = {};
  if (!v.sTitle.trim()) e.sTitle = type === 'notebook' ? 'Enter a notebook name.' : 'Enter a title.';
  else if (others.some((s) => s.type === type && same(s.title, v.sTitle) && (type === 'notebook' || same(s.author, v.sAuthor)))) e.sTitle = `This is already on your shelf. ${taken}`;
  if (type === 'video' && v.sUrl.trim() && !link(v.sUrl)) e.sUrl = 'The link should start with https://';
  return e;
}

export const toSource = (v: SourceText, type: string, id: string): TablesInsert<'sources'> => ({
  id, type, title: v.sTitle.trim(),
  author: type === 'notebook' ? '' : v.sAuthor.trim(),
  url: type === 'video' ? link(v.sUrl)?.href ?? null : null,
  color: type === 'notebook' ? v.color : null,
  cover_id: type === 'book' && v.cover ? Number(v.cover) : null,
});

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string; hint?: string; onText: (text: string) => void };
export const Field = ({ id, label, error, hint, onText, ...attrs }: FieldProps) => (
  <div className="f">
    <label htmlFor={id}>{label}</label>
    <input id={id} autoComplete="off" aria-invalid={!!error} aria-describedby={`${id}-e`} onChange={(e) => onText(e.target.value)} {...attrs} />
    {hint && <p className="hint">{hint}</p>}
    <p className="err" id={`${id}-e`}>{error}</p>
  </div>
);

type Props = {
  v: SourceText; type: string; id: string; bad: SourceErrors; urlHint?: string;
  change: (part: Partial<SourceText>) => void;
  shelf?: Source[]; // books that can be chosen instead of adding the same one again
  onOwn?: (s: Source) => void;
  onPicked?: () => void;
};
export function SourceFields({ v, type, id, bad, urlHint, change, ...find }: Props) {
  return (
    <>
      <Field id="sTitle" label={type === 'notebook' ? 'Notebook name' : 'Title'} value={v.sTitle} error={bad.sTitle}
        onText={(sTitle) => change(sTitle.trim() ? { sTitle } : { sTitle, cover: '' })} />
      {type === 'book' && <Cover v={v} id={id} change={change} {...find} />}
      {type !== 'notebook' && <Field id="sAuthor" label={type === 'video' ? 'Channel or person' : 'Author'} value={v.sAuthor} error={bad.sAuthor} onText={(sAuthor) => change({ sAuthor })} />}
      {type === 'video' && <Field id="sUrl" label="Link (optional)" type="url" inputMode="url" value={v.sUrl} error={bad.sUrl} hint={urlHint} onText={(sUrl) => change({ sUrl })} />}
      {type === 'notebook' && (
        <fieldset>
          <legend>Cover color</legend>
          <div className="sw">
            {Object.entries(COLORS).map(([k, c]) => (
              <label key={k}><input type="radio" name="color" aria-label={k} checked={v.color === k} onChange={() => change({ color: k })} /><span style={{ background: c }} /></label>
            ))}
          </div>
        </fieldset>
      )}
    </>
  );
}

// Books that match the typed title, or the cover the book has now.
function Cover({ v, id, change, shelf = [], onOwn, onPicked }: Pick<Props, 'v' | 'id' | 'change' | 'shelf' | 'onOwn' | 'onPicked'>) {
  const typed = v.sTitle.trim();
  const box = useRef<HTMLDivElement>(null);
  const settled = useRef(typed); // a title that was picked or loaded is not looked up until it is typed again
  const [asked, setAsked] = useState(!typed);
  const [found, setFound] = useState<{ typed: string; books: Book[]; end?: 'done' | 'failed' }>();
  const [tries, setTries] = useState(0); // the free service refuses now and then, usually for less than a minute
  const looking = !v.cover && asked;
  useEffect(() => { if (typed !== settled.current) setAsked(true); }, [typed]);

  useEffect(() => {
    if (!looking || typed.length < 2) return;
    const stop = new AbortController();
    const timer = setTimeout(() => {
      findBooks(typed, stop.signal, (books) => setFound({ typed, books }))
        .then((books) => setFound({ typed, books, end: 'done' }), () => { if (!stop.signal.aborted) setFound({ typed, books: [], end: 'failed' }); });
    }, 400);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [looking, typed, tries]);

  function settle(title: string, part: Partial<SourceText>) {
    settled.current = title;
    setAsked(false);
    change(part);
    box.current!.focus(); // the pressed button is gone
  }

  const look = (b: Pick<Book, 'title' | 'author' | 'cover'>) => ({ id, type: 'book', title: b.title, author: b.author, color: null, cover_id: b.cover });
  if (!looking)
    return (
      <div className="sug" tabIndex={-1} ref={box}>
        <div>
          <span className="mini"><SourceCover source={look({ title: typed, author: v.sAuthor, cover: Number(v.cover) || null })} /></span>
          <span>{v.cover ? 'Real cover' : 'Drawn cover'}</span>
          <button type="button" className="tb" onClick={() => { if (v.cover) settle(typed, { cover: '' }); else { setAsked(true); box.current!.focus(); } }}>{v.cover ? 'Remove' : 'Find a real one'}</button>
        </div>
      </div>
    );

  const ws = words(typed);
  const own = typed.length > 1 ? shelf.filter((s) => s.type === 'book' && fits(s, ws)).slice(0, 3) : [];
  const books = (typed.length > 1 && found?.books || []).filter((b) => fits(b, ws) && !own.some((s) => same(s.title, b.title) && same(s.author, b.author)));
  const state = typed.length < 2 ? 'Start typing and pick your book.'
    : found?.typed !== typed || !found.end ? 'Looking it up…'
    : found.end === 'failed' ? 'The book search is not answering. Fill it in yourself and we draw a cover.'
    : !books.length && !own.length ? 'Not found. Finish the title, or fill it in yourself and we draw a cover.' : '';
  return (
    <div className="sug" tabIndex={-1} ref={box}>
      {own.map((s) => (
        <button key={s.id} type="button" onClick={() => onOwn!(s)}>
          <span className="mini"><SourceCover source={s} /></span>
          <span><b>{s.title}</b><small>{s.author && `${s.author}, `}on your shelf</small></span>
        </button>
      ))}
      {books.map((b) => (
        <button key={`${b.title}|${b.author}`} type="button" onClick={() => { settle(b.title, { sTitle: b.title, sAuthor: b.author, cover: b.cover ? String(b.cover) : '' }); onPicked?.(); }}>
          <span className="mini"><SourceCover source={look(b)} /></span>
          <span><b>{b.title}</b><small>{b.author}</small></span>
        </button>
      ))}
      <p className="hint" role="status">{state}</p>
      {found?.typed === typed && found.end === 'failed' && <button type="button" className="tb" onClick={() => { setFound(undefined); setTries(tries + 1); box.current!.focus(); }}>Search again</button>}
    </div>
  );
}
