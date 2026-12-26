import { expect, test, vi } from 'vitest';
import { countNotes, pagesOf, readAll } from './library';

vi.mock('./supabase', () => ({ supabase: {} }));

const rows = Array.from({ length: 25 }, (_, i) => i);

test('reads every row even when the server returns fewer than asked', async () => {
  const page = async (from: number, to: number) => ({ data: rows.slice(from, Math.min(to + 1, from + 7)), error: null });
  expect(await readAll(page, 10)).toEqual(rows);
});

test('a failed page is an error, not a shorter list', async () => {
  const page = async (from: number) => (from ? { data: null, error: { message: 'offline' } } : { data: rows.slice(0, 10), error: null });
  await expect(readAll(page, 10)).rejects.toThrow('offline');
});

test('note count', () => {
  expect([0, 1, 2].map(countNotes)).toEqual(['0 notes', '1 note', '2 notes']);
});

test('one page or a range', () => {
  expect([{ page: 26, page_to: null }, { page: 26, page_to: 29 }, { page: null, page_to: null }].map(pagesOf)).toEqual(['26', '26–29', '']);
});
