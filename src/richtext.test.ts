import type { ReactNode } from 'react';
import { expect, test } from 'vitest';
import { plain, rich, toMarkdown } from './richtext';

// The few parts of a browser node that toMarkdown reads.
const text = (data: string) => ({ nodeType: 3, data });
const el = (tag: string, kids: unknown[] = [], style = {}) => ({ nodeType: 1, tagName: tag.toUpperCase(), style, childNodes: kids });
const read = (...kids: unknown[]) => toMarkdown(el('div', kids) as unknown as Node);
const draw = (n: ReactNode): unknown[] => {
  if (Array.isArray(n)) return n.flatMap(draw);
  if (typeof n === 'string') return [text(n)];
  const { type, props } = n as { type: string; props: { children?: ReactNode } };
  return [el(type, props.children ? draw(props.children) : [])];
};

test('text comes back from the editor unchanged', () => {
  for (const md of ['Plain', 'a **b** *c* ***d*** e', '***a*****b** *c***d**', 'Intro\n\n- one\n- **two**\n\nEnd', '- only\n- list', '2 \\* 3 <b> \\\\', 'Čaj, *đak* i 日本'])
    expect(read(...draw(rich(md)))).toBe(md);
});

test('reads what browsers make while typing', () => {
  expect(read(text('first'), el('div', [text('second')]), el('div', [el('br')]), el('div', [text('third')]))).toBe('first\nsecond\n\nthird');
  expect(read(text('one\ntwo'))).toBe('one\ntwo');
  expect(read(el('span', [text('bold ')], { fontWeight: '700' }), text('not'))).toBe('**bold** not');
  expect(read(el('div', [el('ul', [el('li', [text('a')]), el('li', [text('b')])])]))).toBe('- a\n- b');
  expect(read(el('div', [el('br')]))).toBe('');
});

test('keeps only text, never tags', () => {
  expect(read(el('script', [text('x')]), el('img'))).toBe('x');
  expect(JSON.stringify(rich('<img onerror=1>'))).toContain('"children":["<img onerror=1>"]');
});

test('plain text for lists and copying', () => {
  expect(plain('**Under**lined\n\n- x')).toBe('Underlined • x');
  expect(plain('a\n\n- x', '\n')).toBe('a\n\n• x');
});
