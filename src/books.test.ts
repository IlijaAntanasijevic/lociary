import { afterEach, expect, test, vi } from 'vitest';
import { findBooks, pickBooks } from './books';

afterEach(() => vi.unstubAllGlobals());

test('the same book listed many times is shown once, with the cover any of them has', () => {
  const docs = [
    { title: 'Quiet Mornings', author_name: ['Lena Vidor'] },
    { title: 'Quiet mornings.', author_name: ['Lena Vidor', 'A Translator'], cover_i: 7 },
    { title: 'Quiet Mornings' },
    { title: 'Quiet Mornings', author_name: ['Someone Else'] },
  ];
  expect(pickBooks(docs, 'quiet mor')).toEqual([
    { title: 'Quiet Mornings', author: 'Lena Vidor', cover: 7 },
    { title: 'Quiet Mornings', author: 'Someone Else', cover: null },
  ]);
});

test('the title comes in the language that was typed', () => {
  const docs = [{ title: 'Tiha jutra', author_name: ['Lena Vidor'], cover_i: 1, editions: { docs: [{ title: 'Quiet Mornings', cover_i: 2 }] } }];
  expect(pickBooks(docs, 'quiet')).toEqual([{ title: 'Quiet Mornings', author: 'Lena Vidor', cover: 2 }]);
  expect(pickBooks(docs, 'tiha')).toEqual([{ title: 'Tiha jutra', author: 'Lena Vidor', cover: 1 }]);
  expect(pickBooks(docs, 'vidor')[0]!.title).toBe('Tiha jutra');
});

test('only books with the typed words, at most five', () => {
  expect(pickBooks([{}, { title: 'Another Book' }, { title: 'Čuvar tišine' }], 'cuvar').map((b) => b.title)).toEqual(['Čuvar tišine']);
  expect(pickBooks(Array.from({ length: 9 }, (_, i) => ({ title: `Book ${i}` })), 'book')).toHaveLength(5);
});

test('one answer out of two is enough, none is an error', async () => {
  const asked: string[] = [];
  const answer = (ok: (q: string) => boolean) => vi.stubGlobal('fetch', async (url: string) => {
    const q = new URL(url).searchParams.get('q')!;
    asked.push(q);
    return ok(q) ? Response.json({ docs: [{ key: '1', title: 'Quiet Mornings' }] }) : new Response('', { status: 503 });
  });
  const { signal } = new AbortController(), show = vi.fn();
  answer((q) => q.endsWith('*'));
  expect(await findBooks('Quiet: "mor', signal, show)).toEqual([{ title: 'Quiet Mornings', author: '', cover: null }]);
  expect(asked).toEqual(['quiet mor', 'quiet mor*']);
  expect(show).toHaveBeenCalledTimes(1);
  answer(() => true);
  expect(await findBooks('quiet', signal, show)).toHaveLength(1);
  answer(() => false);
  await expect(findBooks('quiet', signal, show)).rejects.toThrow();
  expect(await findBooks('?!', signal, show)).toEqual([]);
});
