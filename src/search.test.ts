import { expect, test } from 'vitest';
import type { Chapter, Library, Note, Source } from './library';
import { buildIndex, cut, has, pieces, same, search, words } from './search';

const finds = (query: string, text: string) => has(text, words(query));
const found = (s: string, query: string) => pieces(s, words(query)).filter((p) => p.hit).map((p) => p.t);

test('finds the start of a word, without accents, in more than one language', () => {
  for (const [q, text] of [['habits', 'A small habit'], ['memory', 'old memories'], ['walks', 'Walking home'], ['cafe', 'the Café'], ['CAFÉ', 'the cafe'],
    ['djak', 'dobar đak'], ['navika', 'Male navike'], ['сон', 'Сон и память'], ['zivot', 'Život']] as const) expect(finds(q, text), q).toBe(true);
  expect(finds('bicycle', 'A small habit')).toBe(false);
  expect(finds('art', 'the start')).toBe(false);
});

test('underlines whole found words and keeps the text as written', () => {
  expect(found('The <Café> opens', 'cafe')).toEqual(['Café']);
  expect(found('dobar đak pita', 'djak')).toEqual(['đak']);
  expect(pieces('The <Café> opens', words('cafe')).map((p) => p.t).join('')).toBe('The <Café> opens');
});

test('a long text starts near the found word', () => {
  const long = `${'word '.repeat(60)}needle end`;
  expect(cut(long, words('needle'))).toMatch(/^…(word )+needle end$/);
  expect(cut(long, words('missing'))).toBe(long);
});

test('the same title in other letters is the same', () => {
  expect(same('The Café', ' the cafe ')).toBe(true);
  expect(same('The Café', 'The Cafés')).toBe(false);
});

const source = (id: string, type: string, title: string, author = '') => ({ id, type, title, author }) as Source;
const note = (id: string, source_id: string, title: string, body = '', chapter_id: string | null = null) => ({ id, source_id, title, body, chapter_id }) as Note;
const library: Library = {
  sources: [source('b', 'book', 'Quiet Mornings', 'Lena Vidor'), source('v', 'video', 'Sleep and memory')],
  chapters: [{ id: 'c', name: '3. The Évening' } as Chapter],
  notes: [note('1', 'v', 'Sketch'), note('2', 'b', 'Coffee', 'Ten **pages** first', 'c'), note('3', 'b', '', 'I sleep in the morning')],
};
const run = (query: string, type = 'all') => {
  const r = search(buildIndex(library), words(query), type);
  return [r.sources.map((s) => s.id).join(''), r.notes.map((n) => n.id).join('')];
};

test('searches notes together with their source; a match in the note itself comes first', () => {
  expect(run('sleep')).toEqual(['v', '31']);
  expect(run('lena coffee')).toEqual(['', '2']);
  expect(run('evening')).toEqual(['', '2']);
  expect(run('pages')).toEqual(['', '2']);
  expect(run('sleep', 'video')).toEqual(['v', '1']);
  expect(run('')).toEqual(['', '123']);
});
