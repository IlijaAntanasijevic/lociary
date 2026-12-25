export function clock(s: number) {
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, z = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${z}` : `${m}:${z}`;
}

export function link(text: string | null): URL | null {
  try {
    const u = new URL((text ?? '').trim());
    return /^https?:$/.test(u.protocol) ? u : null;
  } catch {
    return null;
  }
}

export const isYouTube = (u: URL) => /(^|\.)(youtube\.com|youtu\.be)$/.test(u.hostname);

// Takes 12:40, 12,40, 12.40, 1:02:03, minutes only, or a link with a time. null means not valid.
export function parseTime(text: string): number | null {
  const v = text.trim(), u = link(v);
  if (u) {
    const t = u.searchParams.get('t') || u.searchParams.get('start') || '';
    const m = t.match(/^(?:(\d{1,3})h)?(?:(\d{1,5})m)?(?:(\d{1,6})s?)?$/);
    return t && m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : null;
  }
  if (!/^\d{1,4}([:.,]\d{1,2}){0,2}$/.test(v)) return null;
  const p = v.split(/[:.,]/).map(Number);
  if (p.slice(1).some((x) => x > 59)) return null;
  return p.length === 1 ? p[0]! * 60 : p.reduce((a, x) => a * 60 + x, 0);
}

// Only YouTube takes the time in the address; any other link opens from the start.
export function openAt(url: string | null, seconds: number | null) {
  const u = link(url);
  if (u && isYouTube(u) && seconds != null) u.searchParams.set('t', `${seconds}s`);
  return u?.href;
}
