import { expect, test } from 'vitest';
import { clock, link, openAt, parseTime } from './time';

test('reads a time the way people type it', () => {
  expect(['12:40', '12,40', ' 12.40 ', '12', '1:02:03', '0:05'].map(parseTime)).toEqual([760, 760, 760, 720, 3723, 5]);
  expect(['12:75', 'abc', '', '1:2:3:4', '-5', '99999999999'].map(parseTime)).toEqual([null, null, null, null, null, null]);
});

test('reads the time from a link', () => {
  expect(parseTime('https://youtu.be/x?t=1m5s')).toBe(65);
  expect(parseTime('https://www.youtube.com/watch?v=x&t=760')).toBe(760);
  expect(parseTime('https://youtu.be/x')).toBe(null);
});

test('shows a time', () => {
  expect([5, 760, 3723].map(clock)).toEqual(['0:05', '12:40', '1:02:03']);
});

test('opens a video at the saved time', () => {
  expect(openAt('https://www.youtube.com/watch?v=x&t=9', 760)).toBe('https://www.youtube.com/watch?v=x&t=760s');
  expect(openAt('https://www.youtube.com/watch?v=x', null)).toBe('https://www.youtube.com/watch?v=x');
  expect(openAt('https://example.com/a', 760)).toBe('https://example.com/a');
  expect(openAt(null, 760)).toBe(undefined);
});

test('only web links are links', () => {
  expect(link('javascript:alert(1)')).toBe(null);
  expect(link('https://youtube.com.example.com')?.hostname).toBe('youtube.com.example.com');
  expect(openAt('https://youtube.com.example.com/', 5)).toBe('https://youtube.com.example.com/');
});
