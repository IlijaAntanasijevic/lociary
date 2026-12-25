import type { Library, Note, Source } from './library';
import { plain } from './richtext';

// Lower case, without accents; "đ" reads as "dj".
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'dj');
const split = (s: string) => fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// shortcut: strips common English and Serbian endings only (misses run/running), use a real stemmer per language if it gets in the way
const ENDINGS = ['ama', 'ima', 'ies', 'ing', 'es', 'ed', 'a', 'e', 'i', 'o', 'u', 's', 'y'];
function stem(w: string) {
  const end = ENDINGS.find((e) => w.endsWith(e) && w.length - e.length >= 4);
  return end ? w.slice(0, -end.length) : w;
}

export const words = (query: string) => split(query).map(stem);
const index = (s: string) => ` ${split(s).join(' ')}`;
export const has = (s: string, ws: string[]) => ws.every((w) => index(s).includes(` ${w}`));
export const same = (a: string, b: string) => index(a) === index(b);

// Cuts the text into pieces and says which ones are found words.
export const pieces = (s: string, ws: string[]) =>
  s.split(/([\p{L}\p{N}\p{M}]+)/u).map((t, i) => ({ t, hit: i % 2 === 1 && ws.some((w) => fold(t).startsWith(w)) }));

// Starts a long text near the first found word, so the row shows it.
export function cut(s: string, ws: string[]) {
  let at = 0;
  for (const { t, hit } of pieces(s, ws)) {
    if (hit) return at < 90 ? s : `…${s.slice(s.indexOf(' ', at - 50) + 1)}`;
    at += t.length;
  }
  return s;
}

// The folded text of every note, prepared once so that typing stays fast.
export function buildIndex({ sources, chapters, notes }: Library) {
  const bySource = new Map(sources.map((s) => [s.id, { source: s, text: index(`${s.title} ${s.author}`) }]));
  const byChapter = new Map(chapters.map((c) => [c.id, index(c.name)]));
  return {
    sources: [...bySource.values()],
    notes: notes.map((note) => ({ note, own: index(`${note.title} ${plain(note.body)}`), from: bySource.get(note.source_id)!, chapter: byChapter.get(note.chapter_id ?? '') ?? '' })),
  };
}

// Every word has to be in the note, its source or its chapter. Notes with more of the words in their own text come first, then newer ones.
export function search(idx: ReturnType<typeof buildIndex>, ws: string[], type: string): { sources: Source[]; notes: Note[] } {
  const inside = (text: string) => ws.filter((w) => text.includes(` ${w}`)).length;
  const ofType = (s: Source) => type === 'all' || s.type === type;
  return {
    sources: ws.length ? idx.sources.filter((s) => ofType(s.source) && inside(s.text) === ws.length).map((s) => s.source) : [],
    notes: idx.notes
      .filter((n) => ofType(n.from.source) && inside(n.own + n.from.text + n.chapter) === ws.length)
      .map((n) => ({ note: n.note, score: inside(n.own) }))
      .sort((a, b) => b.score - a.score)
      .map((n) => n.note),
  };
}
