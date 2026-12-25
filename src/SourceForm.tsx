import { type FormEvent, useEffect, useRef, useState } from 'react';
import { type Chapter, type Source, chaptersOf, countNotes, deleteChapter, deleteSource, loadLibrary, mergeSource, put, saveChapter, saveSource } from './library';
import { back, leave } from './route';
import { same } from './search';
import { Field, SourceFields, type SourceText, checkSource, toSource } from './SourceFields';
import { CROSS, Icon, Screen, type Shared } from './ui';

export function SourceForm({ source: s, library, update, toast, ask }: Shared & { source: Source }) {
  const form = useRef<HTMLFormElement>(null);
  const [v, setV] = useState<SourceText>({ sTitle: s.title, sAuthor: s.author, sUrl: s.url ?? '', color: s.color ?? 'blue', cover: s.cover_id ? String(s.cover_id) : '' });
  const [names, setNames] = useState<Record<string, string>>({}); // only the chapters whose name was touched
  const [bad, setBad] = useState<Record<string, string | undefined>>({});
  const [changed, setChanged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState('');

  const chapters = chaptersOf(library, s.id), nameOf = (c: Chapter) => names[c.id] ?? c.name;
  const count = library.notes.filter((n) => n.source_id === s.id).length;
  const others = library.sources.filter((x) => x.type === s.type && x.id !== s.id);
  useEffect(() => { form.current!.querySelector<HTMLElement>('[aria-invalid=true]')?.focus(); }, [bad]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const errors: typeof bad = checkSource(v, s.type, others, 'You can join the two at the bottom of this page.');
    for (const c of chapters) {
      if (!nameOf(c).trim()) errors[c.id] = 'Enter a chapter name.';
      else if (names[c.id] !== undefined && chapters.some((x) => x.id !== c.id && same(nameOf(x), nameOf(c)))) errors[c.id] = 'Another chapter has this name.';
    }
    setBad(errors);
    if (Object.keys(errors).length) return;
    setBusy(true);
    try {
      const saved = await saveSource(toSource(v, s.type, s.id));
      update((l) => ({ ...l, sources: put(l.sources, saved) }));
      for (const c of chapters.filter((x) => nameOf(x).trim() !== x.name)) {
        const row = await saveChapter({ id: c.id, source_id: s.id, name: nameOf(c).trim() });
        update((l) => ({ ...l, chapters: put(l.chapters, row) }));
      }
      back();
      toast('Saved');
    } catch {
      setBusy(false);
      toast('Not saved. Your changes are still here. Check your connection and try again.', 6000);
    }
  }

  // Runs a deletion or a move; when it fails, everything stays as it was and can be tried again.
  async function run(work: () => Promise<void>, failed: string) {
    setBusy(true);
    try {
      await work();
    } catch {
      toast(`${failed} Check your connection and try again.`, 6000);
    }
    setBusy(false);
  }

  function removeChapter(c: Chapter) {
    const inside = library.notes.filter((n) => n.chapter_id === c.id).length;
    ask({
      title: 'Delete this chapter?', text: `${inside ? `Its ${countNotes(inside)} will stay in the book, without a chapter.` : 'It has no notes.'} This can’t be undone.`, yes: 'Delete chapter', no: 'Keep',
      onYes: () => run(async () => {
        await deleteChapter(c.id);
        update((l) => ({ ...l, chapters: l.chapters.filter((x) => x.id !== c.id), notes: l.notes.map((n) => (n.chapter_id === c.id ? { ...n, chapter_id: null } : n)) }));
        toast('Chapter deleted');
      }, 'Not deleted.'),
    });
  }

  function remove() {
    ask({
      title: `Delete this ${s.type}?`, text: `${count ? `“${s.title}” and its ${countNotes(count)} will be gone.` : `“${s.title}” has no notes.`} This can’t be undone.`,
      yes: count ? `Delete with ${countNotes(count)}` : 'Delete', no: 'Keep',
      onYes: () => run(async () => {
        await deleteSource(s.id);
        leave(s.id);
        update((l) => ({ sources: l.sources.filter((x) => x.id !== s.id), chapters: l.chapters.filter((x) => x.source_id !== s.id), notes: l.notes.filter((x) => x.source_id !== s.id) }));
        toast(`Deleted “${s.title}”`);
      }, 'Not deleted.'),
    });
  }

  function join() {
    const to = others.find((x) => x.id === target)!;
    ask({
      title: 'Join these two?', text: `${count ? `${countNotes(count)} will move to “${to.title}”, and this copy` : 'This copy'} of “${s.title}” will be deleted. This can’t be undone.`, yes: 'Join', no: 'Keep both',
      onYes: () => run(async () => {
        await mergeSource(s.id, to.id);
        const fresh = await loadLibrary();
        leave(s.id);
        update(() => fresh);
        toast(`Joined with “${to.title}”`);
      }, 'Could not finish.'),
    });
  }

  function close() {
    if (!changed) return back();
    ask({ title: 'Discard changes?', text: 'What you changed will not be saved.', yes: 'Discard', no: 'Keep editing', onYes: back });
  }

  return (
    <Screen
      bar={
        <div className="bar">
          <button className="ib" onClick={close} aria-label="Close"><Icon d={CROSS} /></button>
          <h1 tabIndex={-1}>Edit {s.type}</h1>
          <button className="tb" type="submit" form="form" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      }
    >
      <div inert={busy}>
        <form id="form" ref={form} noValidate onSubmit={submit}>
          <SourceFields v={v} type={s.type} id={s.id} bad={bad} change={(part) => { setV((old) => ({ ...old, ...part })); setChanged(true); }} />
          {chapters.length > 0 && (
            <fieldset className="chs">
              <legend>Chapters</legend>
              {chapters.map((c, i) => (
                <div key={c.id}>
                  <Field id={c.id} label={`Chapter ${i + 1} of ${chapters.length}`} value={nameOf(c)} error={bad[c.id]} onText={(name) => { setNames({ ...names, [c.id]: name }); setChanged(true); }} />
                  <button type="button" className="ib" aria-label={`Delete chapter ${c.name}`} onClick={() => removeChapter(c)}><Icon d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" /></button>
                </div>
              ))}
              <p className="hint">Chapters follow the pages of their notes. Add a new one while writing a note.</p>
            </fieldset>
          )}
        </form>
        <div className="acts">
          {others.length > 0 && (
            <div className="f">
              <label htmlFor="target">Added twice? Join it with</label>
              <select id="target" value={target} onChange={(e) => setTarget(e.target.value)}>
                <option value="">Choose…</option>
                {others.map((x) => <option key={x.id} value={x.id}>{[x.title, x.author].filter(Boolean).join(', ')}</option>)}
              </select>
              {target && <button className="b" onClick={join}>{count ? `Move ${countNotes(count)} there` : 'Join'}</button>}
            </div>
          )}
          <button className="b d" onClick={remove}>Delete {s.type}</button>
        </div>
      </div>
    </Screen>
  );
}
