import { expect, test } from 'vitest';
import { place, toMarkdown, toNote } from './bookopedia.mjs';

test('single stars become bold, a star without a pair stays a star', () => {
  expect(toMarkdown('*Main idea*\n\nthe *body* and *two words*.')).toBe('**Main idea**\n\nthe **body** and **two words**.');
  expect(toMarkdown('*a footnote')).toBe('\\*a footnote');
  expect(toMarkdown('2 * 3 * 4 \\ 5')).toBe('2 \\* 3 \\* 4 \\\\ 5');
});

test('lists, numbers and stray signs', () => {
  expect(toMarkdown('Three things:\n - one\n\t- *two*\n1) three\n# four\n-five')).toBe('Three things:\n- one\n- **two**\n1) three\n# four\n-five');
  expect(toMarkdown('\n\n\x0e Čaj\r\nđak  \n')).toBe('Čaj\nđak');
});

test('pages', () => {
  expect(place('34')).toEqual({ page: 34, more: '' });
  expect(place('25-26')).toEqual({ page: 25, more: 'Pages 25–26' });
  expect(place('215,219,221')).toEqual({ page: 215, more: 'Pages 215, 219, 221' });
  for (const none of [null, '', '0']) expect(place(none)).toEqual({ page: null, more: '' });
});

test('a whole note', () => {
  expect(toNote({ id: 'AB', source: 'CD', kind: 'text', text: 'Rest', pages: '3-4', starred: 1, added: 0 })).toEqual({
    id: 'ab', source_id: 'cd', kind: 'text', body: 'Rest\n\nPages 3–4', page: 3, starred: true, created_at: '2001-01-01T00:00:00.000Z',
  });
});
