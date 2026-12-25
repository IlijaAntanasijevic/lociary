import { afterEach, expect, test, vi } from 'vitest';
import { type Draft, getDraft, setDraft } from './drafts';

const draft = (text: string) => ({ text }) as Draft;
const storage = (setItem?: () => void) => {
  const kept: Record<string, string> = {};
  return { getItem: (k: string) => kept[k] ?? null, setItem: setItem ?? ((k: string, v: string) => { kept[k] = v; }) };
};
afterEach(() => vi.unstubAllGlobals());

test('a draft is kept per account and per screen until it is removed', () => {
  vi.stubGlobal('localStorage', storage());
  setDraft('ana', 'new', draft('half a thought'));
  setDraft('ana', 'edit-1', draft('other'));
  expect(getDraft('ana', 'new')).toEqual({ text: 'half a thought' });
  expect(getDraft('bo', 'new')).toBeUndefined();
  setDraft('ana', 'new');
  expect(getDraft('ana', 'new')).toBeUndefined();
  expect(getDraft('ana', 'edit-1')).toEqual({ text: 'other' });
});

test('a full or closed browser storage does not lose the draft while the app is open', () => {
  vi.stubGlobal('localStorage', storage(() => { throw new Error('full'); }));
  setDraft('cy', 'new', draft('still here'));
  expect(getDraft('cy', 'new')).toEqual({ text: 'still here' });
});
