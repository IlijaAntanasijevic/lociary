import { type FormEvent, type InputHTMLAttributes, type ReactNode, useEffect, useRef, useState } from 'react';
import { type Draft, getDraft, setDraft } from './drafts';
import { Editor } from './Editor';
import { type Note, put, saveChapter, saveNote, saveSource } from './library';
import { back, replace } from './route';
import { same } from './search';
import { clock, link, parseTime } from './time';
import { COLORS, CROSS, GROUPS, Icon, KINDS, Screen, type Shared } from './ui';

const NEW: Record<string, string> = { book: 'New book…', video: 'New video or post…', notebook: 'New notebook…' };

const blank = (): Draft => ({
  id: crypto.randomUUID(), kind: 'quote', source: '', page: '', time: '', title: '', text: '',
  chapter: '', newChapterId: crypto.randomUUID(), chName: '',
  newSourceId: crypto.randomUUID(), sTitle: '', sAuthor: '', sUrl: '', color: 'blue',
});
const fromNote = (n: Note): Draft => ({
  ...blank(), id: n.id, kind: n.kind, source: n.source_id, chapter: n.chapter_id ?? '', title: n.title, text: n.body,
  page: n.page ? String(n.page) : '', time: n.seconds != null ? clock(n.seconds) : '',
});

type Props = Shared & { note?: Note; sourceId?: string };
type Next = { draft: Partial<Draft>; page: number | null };

// "Save and add next" starts a fresh form that keeps the source, chapter and kind.
export function NoteForm(props: Props) {
  const [round, setRound] = useState<{ n: number; next?: Next }>({ n: 0 });
  return <Form key={round.n} {...props} next={round.next} onNext={(next) => setRound({ n: round.n + 1, next })} />;
}

function Form({ note, sourceId, next, onNext, userId, library, update, toast, ask }: Props & { next?: Next; onNext: (n: Next) => void }) {
  const name = note ? `edit-${note.id}` : 'new';
  const form = useRef<HTMLFormElement>(null);
  const [found] = useState(() => getDraft(userId, name));
  const [v, setV] = useState<Draft>(() => ({ ...(note ? fromNote(note) : { ...blank(), source: sourceId ?? '', ...next?.draft }), ...found }));
  const [bad, setBad] = useState<Partial<Record<keyof Draft, string>>>({});
  const [full, setFull] = useState(false);
  const [busy, setBusy] = useState(false);

  const isNew = v.source in NEW;
  const source = library.sources.find((s) => s.id === v.source);
  const type = isNew ? v.source : source?.type;
  const chapters = library.chapters.filter((c) => c.source_id === v.source).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const chapter = type !== 'book' ? '' : v.chapter === 'new' || chapters.some((c) => c.id === v.chapter) ? v.chapter : '';

  useEffect(() => {
    if (found) toast('Your unfinished note is back');
    if (next) document.getElementById(type === 'video' ? 'text' : 'page')?.focus();
    else if (note && !note.body) document.getElementById('text')!.focus();
  }, []);
  useEffect(() => { form.current!.querySelector<HTMLElement>('[aria-invalid=true]')?.focus(); }, [bad]);

  function change(part: Partial<Draft>) {
    const d = { ...v, ...part };
    setV(d);
    setDraft(userId, name, d);
  }

  function check() {
    const e: typeof bad = {};
    const page = v.page.trim(), time = v.time.trim(), seconds = type === 'video' && time ? parseTime(time) : null;
    if (!type) e.source = 'Choose a book, video or notebook, so the note has a place.';
    if (isNew && !v.sTitle.trim()) e.sTitle = type === 'notebook' ? 'Enter a notebook name.' : 'Enter a title.';
    else if (isNew && library.sources.some((s) => s.type === type && same(s.title, v.sTitle) && (type === 'notebook' || same(s.author, v.sAuthor))))
      e.sTitle = 'This is already on your shelf. Choose it in the list above.';
    if (v.source === 'video' && v.sUrl.trim() && !link(v.sUrl)) e.sUrl = 'The link should start with https://';
    if (type && type !== 'video') {
      if (page ? !/^[1-9]\d{0,4}$/.test(page) : type === 'notebook') e.page = page ? 'Enter a page number, like 84.' : 'Enter the page, so you can find it later.';
    }
    if (chapter === 'new' && !v.chName.trim()) e.chName = 'Enter a chapter name.';
    else if (chapter === 'new' && chapters.some((c) => c.id !== v.newChapterId && same(c.name, v.chName))) e.chName = 'This chapter already exists. Choose it in the list above.';
    if (type === 'video' && time && seconds === null) e.time = 'Enter it as 12:40, or paste a link that includes a time.';
    if (!v.title.trim() && !v.text) e.title = 'Add some text, or at least what the note is about.';
    setBad(e);
    return Object.keys(e).length ? null : { page: type !== 'video' && page ? Number(page) : null, seconds };
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const more = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.name === 'next';
    const place = check();
    if (!place) return setFull(false);
    setBusy(true);
    try {
      let source_id = v.source, chapter_id = chapter || null;
      const done: Partial<Draft> = {}; // if a later step fails, the next try uses what is already saved
      if (isNew) {
        const s = await saveSource({
          id: v.newSourceId, type: v.source, title: v.sTitle.trim(),
          author: v.source === 'notebook' ? '' : v.sAuthor.trim(),
          url: v.source === 'video' ? link(v.sUrl)?.href ?? null : null,
          color: v.source === 'notebook' ? v.color : null,
        });
        update((l) => ({ ...l, sources: put(l.sources, s) }));
        done.source = source_id = s.id;
        change(done);
      }
      if (chapter === 'new') {
        const c = await saveChapter({ id: v.newChapterId, source_id, name: v.chName.trim() });
        update((l) => ({ ...l, chapters: put(l.chapters, c) }));
        done.chapter = chapter_id = c.id;
        change(done);
      }
      const saved = await saveNote({
        id: v.id, source_id, kind: v.kind, title: v.title.trim(), body: v.text, ...place, chapter_id,
      });
      setDraft(userId, name);
      update((l) => ({ ...l, notes: put(l.notes, saved) }));
      if (more) {
        onNext({ draft: { source: source_id, chapter: chapter_id ?? '', kind: v.kind }, page: saved.page });
        return toast('Saved. Add the next one');
      }
      if (note) back();
      else replace(`note-${saved.id}`);
      toast('Saved');
    } catch {
      setBusy(false);
      toast('Not saved. Your note is kept here. Check your connection and try again.', 6000);
    }
  }

  function close() {
    if (!getDraft(userId, name)) return back();
    ask({ title: 'Discard changes?', text: 'What you typed will not be saved.', yes: 'Discard', no: 'Keep writing', onYes: () => { setDraft(userId, name); back(); } });
  }

  const error = (id: keyof Draft) => <p className="err" id={`${id}-e`}>{bad[id]}</p>;
  const field = (id: keyof Draft, label: string, attrs: InputHTMLAttributes<HTMLInputElement> = {}, hint?: ReactNode) => (
    <div className="f">
      <label htmlFor={id}>{label}</label>
      <input id={id} value={v[id]} autoComplete="off" aria-invalid={!!bad[id]} aria-describedby={`${id}-e`} onChange={(e) => change({ [id]: e.target.value })} {...attrs} />
      {hint && <p className="hint">{hint}</p>}
      {error(id)}
    </div>
  );

  const lastPage = Math.max(0, ...library.notes.filter((n) => n.source_id === v.source).map((n) => n.page ?? 0));
  const hint = type === 'video' ? 'You can also paste a YouTube link that includes a time.'
    : next?.page ? `Your last note was from page ${next.page}.`
    : [type === 'notebook' && 'No page numbers? Write one in the corner as you go.', lastPage > 0 && `The furthest page so far is ${lastPage}.`].filter(Boolean).join(' ');

  return (
    <Screen
      bar={
        <div className="bar">
          <button className="ib" onClick={close} aria-label="Close"><Icon d={CROSS} /></button>
          <h1 tabIndex={-1}>{note ? 'Edit note' : 'New note'}</h1>
          <button className="tb" type="submit" form="form" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      }
    >
      <form id="form" ref={form} noValidate className={full ? 'full' : ''} onSubmit={submit} inert={busy}>
        <div className="two">
          <div className="f">
            <label htmlFor="source">Where it’s from</label>
            <select id="source" value={type ? v.source : ''} aria-invalid={!!bad.source} aria-describedby="source-e" onChange={(e) => change({ source: e.target.value, chapter: '' })}>
              <option value="">Choose…</option>
              {Object.entries(NEW).map(([k, t]) => <option key={k} value={k}>{t}</option>)}
              {GROUPS.map(([k, t]) => {
                const items = library.sources.filter((s) => s.type === k);
                return items.length > 0 && <optgroup key={k} label={t}>{items.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</optgroup>;
              })}
            </select>
            {error('source')}
          </div>
          {type === 'video' ? field('time', 'Time', { inputMode: 'text', placeholder: '12:40' }) : type && field('page', 'Page', { inputMode: 'numeric' })}
        </div>
        {hint && <p className="hint place">{hint}</p>}
        {isNew && (
          <div className="new">
            {field('sTitle', type === 'notebook' ? 'Notebook name' : 'Title')}
            {type !== 'notebook' && field('sAuthor', type === 'video' ? 'Channel or person' : 'Author')}
            {type === 'video' && field('sUrl', 'Link (optional)', {
              type: 'url', inputMode: 'url',
              onChange: (e) => {
                const sUrl = e.target.value, t = link(sUrl) && parseTime(sUrl);
                change(t !== null ? { sUrl, time: clock(t) } : { sUrl });
              },
            }, 'If the link includes a time, it is filled in for you.')}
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
          </div>
        )}
        {type === 'book' && (
          <div className="f">
            <label htmlFor="chapter">Chapter (optional)</label>
            <select id="chapter" value={chapter} onChange={(e) => change({ chapter: e.target.value })}>
              <option value="">No chapter</option>
              <option value="new">New chapter…</option>
              {chapters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
        {chapter === 'new' && <div className="new">{field('chName', 'Chapter name', {}, 'For example “3. Attention in motion”.')}</div>}
        <fieldset>
          <legend>What is this</legend>
          <div className="seg">
            {KINDS.map(([k, t]) => (
              <label key={k}><input type="radio" name="kind" checked={v.kind === k} onChange={() => change({ kind: k })} /><span>{t}</span></label>
            ))}
          </div>
        </fieldset>
        <div className="f write">
          <label id="textL">Text</label>
          <Editor initial={v.text} onChange={(text) => change({ text })} full={full} onFull={() => setFull(!full)} />
          <p className="hint">You can leave this empty and type it up later.</p>
        </div>
        {field('title', 'What it’s about (optional with text)', {}, 'Short, the way you would look for it later.')}
        {!note && <button className="b p" name="next" disabled={busy}>Save and add next</button>}
      </form>
    </Screen>
  );
}
