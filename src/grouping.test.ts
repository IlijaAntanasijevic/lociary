import { expect, test, vi } from 'vitest';
import { groupNotes, noteOfDay, pageMap, partOf } from './grouping';
import type { Chapter, Note, Source } from './library';

vi.mock('./supabase', () => ({ supabase: {} }));

const book = { id: 'b', type: 'book' } as Source, video = { id: 'v', type: 'video' } as Source;
const note = (id: string, page: number | null, more: Partial<Note> = {}) =>
  ({ id, page, seconds: null, chapter_id: null, body: 'x', kind: 'quote', starred: false, created_at: id, ...more }) as Note;
const many = Array.from({ length: 20 }, (_, i) => note(`n${i}`, (i + 1) * 15)); // pages 15 to 300
const shape = (g: ReturnType<typeof groupNotes>) => g.map((x) => [x.title, x.pages, x.notes.length]);

test('a map needs many notes with pages, and never has more than seven parts', () => {
  expect(pageMap(book, many)).toEqual({ step: 50, count: 6 });
  expect(pageMap(book, many.slice(0, 12))).toBe(null);
  expect(pageMap(video, many)).toBe(null);
  expect(pageMap(book, many.map((n) => ({ ...n, page: null })))).toBe(null);
  for (const last of [71, 999, 4000, 99999]) expect(pageMap(book, [...many, note('z', last)])!.count).toBeLessThanOrEqual(7);
});

test('the edge of a page range belongs to the range that names it', () => {
  const map = { step: 50, count: 6 };
  expect([1, 50, 51, 300, null].map((p) => partOf(note('a', p), map))).toEqual([1, 1, 2, 6, 0]);
});

test('few notes stay in one list', () => {
  expect(shape(groupNotes(book, [], many.slice(0, 3), many.slice(0, 3)))).toEqual([['', '', 3]]);
  expect(groupNotes(book, [], [], many)).toEqual([]);
});

test('many notes are grouped by page range; a filter keeps the same ranges', () => {
  const all = [...many, note('none', null)];
  expect(shape(groupNotes(book, [], all, all))).toEqual([
    ['Pages 1–50', '', 3], ['Pages 51–100', '', 3], ['Pages 101–150', '', 4], ['Pages 151–200', '', 3], ['Pages 201–250', '', 3], ['Pages 251–300', '', 4], ['No page', '', 1]]);
  expect(shape(groupNotes(book, [], [many[19]!], all))).toEqual([['Pages 251–300', '', 1]]);
});

test('chapters come in the order of the book, and notes without one are not lost', () => {
  const chapters = [{ id: 'late', name: 'Late' }, { id: 'early', name: 'Early' }, { id: 'empty', name: 'Empty' }] as Chapter[];
  const all = [note('1', 5, { chapter_id: 'early' }), note('2', 7, { page_to: 9, chapter_id: 'early' }), note('3', 80, { chapter_id: 'late' }), note('4', null)];
  expect(shape(groupNotes(book, chapters, all, all))).toEqual([['Early', 'p. 5–9', 2], ['Late', 'p. 80', 1], ['No chapter', '', 1]]);
});

test('note of the day: starred first, plain passages and empty notes never', () => {
  const today = new Date(2026, 11, 26, 8), night = new Date(2026, 11, 26, 23);
  expect(noteOfDay([note('t', 1, { kind: 'text', starred: true }), note('e', 1, { body: '' })], today)).toBeUndefined();
  expect(noteOfDay([note('a', 1), note('s', 1, { starred: true })], today)!.id).toBe('s');
  expect(noteOfDay(many, today)).toBe(noteOfDay(many, night));
  expect(noteOfDay([...many].reverse(), today)).toBe(noteOfDay(many, today));
  const days = Array.from({ length: 60 }, (_, d) => noteOfDay(many, new Date(2026, 0, 1 + d))!.id);
  expect(new Set(days).size).toBeGreaterThan(10);
});
