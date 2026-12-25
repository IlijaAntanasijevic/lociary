import { useSyncExternalStore } from 'react';

// Screens live in the address after "#", so the phone's back button works.
const here = () => location.hash.slice(1);
let current = here(), trail = [current], returning = false, moved = false;
const scrolls: Record<string, number> = {};
const listeners = new Set<() => void>();

function follow() {
  const r = here();
  if (r === current) return;
  returning = trail.at(-2) === r;
  if (returning) trail.pop();
  else trail.push(r);
  moved = true;
  current = r;
  listeners.forEach((f) => f());
}
addEventListener('hashchange', follow);

export const useRoute = () =>
  useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => current);

export function replace(route: string) {
  trail.pop();
  history.replaceState(null, '', `#${route}`);
  follow();
}
export const back = () => { if (trail.length > 1) history.back(); else location.hash = ''; };
// After a deletion: goes back past every screen of the deleted item.
export function leave(id: string) {
  let n = 1;
  while (trail.at(-1 - n)?.endsWith(id)) n++;
  if (n >= trail.length) return replace('');
  trail.splice(-n, n - 1);
  history.go(-n);
}
export const isReturning = () => returning;
export const hasMoved = () => moved;
export const saveScroll = (y: number) => { scrolls[current] = y; };
export const startScroll = () => (returning ? scrolls[current] ?? 0 : 0);
