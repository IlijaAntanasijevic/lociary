import { type Chapter, type Note, type Source, position } from './library';

// Page ranges for the map: a round size that gives at most seven parts.
export function pageMap(source: Source, all: Note[]) {
  const max = Math.max(0, ...all.map((n) => n.page ?? 0));
  const step = [10, 25, 50, 100, 250, 500].find((x) => max / x <= 7) ?? Math.ceil(max / 7);
  const count = Math.ceil(max / step);
  return source.type !== 'video' && all.length > 12 && count > 1 ? { step, count } : null;
}
export type PageMap = NonNullable<ReturnType<typeof pageMap>>;
export const partOf = (n: Note, { step }: PageMap) => (n.page ? Math.ceil(n.page / step) : 0); // 0 has no page

export type Group = { title: string; pages: string; notes: Note[] };

// Splits the shown notes by chapter when the book has any, otherwise by page range once there are many.
// The groups come from all notes, so filtering never renames or reorders them.
export function groupNotes(source: Source, chapters: Chapter[], shown: Note[], all: Note[]): Group[] {
  const map = pageMap(source, all);
  const first = (c: Chapter) => Math.min(...all.filter((n) => n.chapter_id === c.id).map(position));
  const used = chapters.filter((c) => all.some((n) => n.chapter_id === c.id)).map((c) => ({ c, at: first(c) })).sort((a, b) => (a.at === b.at ? 0 : a.at - b.at));
  let groups: Group[] = [{ title: '', pages: '', notes: shown }];
  if (used.length)
    groups = [
      ...used.map(({ c }) => {
        const notes = shown.filter((n) => n.chapter_id === c.id), p = notes.flatMap((n) => [n.page ?? [], n.page_to ?? []].flat());
        const from = Math.min(...p), to = Math.max(...p);
        return { title: c.name, pages: !p.length ? '' : from === to ? `p. ${from}` : `p. ${from}–${to}`, notes };
      }),
      { title: 'No chapter', pages: '', notes: shown.filter((n) => !used.some(({ c }) => c.id === n.chapter_id)) },
    ];
  else if (map)
    groups = [
      ...Array.from({ length: map.count }, (_, i) => ({ title: `Pages ${i * map.step + 1}–${(i + 1) * map.step}`, pages: '', notes: shown.filter((n) => partOf(n, map) === i + 1) })),
      { title: 'No page', pages: '', notes: shown.filter((n) => partOf(n, map) === 0) },
    ];
  return groups.filter((g) => g.notes.length);
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h ^ (h >>> 15)) >>> 0;
}

// One note per local day: starred ones first, plain passages never.
// The lowest hash wins, so a note added during the day rarely changes the choice.
export function noteOfDay(notes: Note[], now = new Date()): Note | undefined {
  const own = notes.filter((n) => n.body && n.kind !== 'text'), starred = own.filter((n) => n.starred);
  const day = now.toDateString();
  return (starred.length ? starred : own).map((n) => ({ n, h: hash(n.id + day) })).sort((a, b) => a.h - b.h)[0]?.n;
}
