import type { ReactNode } from 'react';

// Note text is a small part of Markdown: **bold**, *italic*, "- " list item, "\" before a literal star.
type Run = { t: string; b: boolean; i: boolean };
type Line = { li: boolean; r: Run[] };

function runs(l: string): Run[] {
  const out: Run[] = [];
  let b = false, i = false, t = '';
  const push = () => { if (t) out.push({ t, b, i }); t = ''; };
  for (let k = 0; k < l.length; k++) {
    if (l[k] === '\\' && k + 1 < l.length) t += l[++k];
    else if (l[k] === '*') {
      push();
      if (l[k + 1] === '*') { b = !b; k++; } else i = !i;
    } else t += l[k];
  }
  push();
  return out;
}

const lines = (md: string): Line[] =>
  md.split('\n').map((l) => (l.startsWith('- ') ? { li: true, r: runs(l.slice(2)) } : { li: false, r: runs(l) }));

export const plain = (md: string, sep = ' ') =>
  lines(md).map((l) => (l.li ? '• ' : '') + l.r.map((x) => x.t).join('')).filter((l) => l || sep !== ' ').join(sep);

// Builds React elements, never an HTML string, so nothing in a note can run as code.
export function rich(md: string, paint: (t: string, key: number) => ReactNode = (t) => t): ReactNode[] {
  const out: ReactNode[] = [];
  let items: ReactNode[] = [];
  const endList = () => { if (items.length) out.push(<ul key={`l${out.length}`}>{items}</ul>); items = []; };
  lines(md).forEach((l, n) => {
    const text = l.r.map(({ t, b, i }, k) => {
      const p = paint(t, k), x = i ? <i key={k}>{p}</i> : p;
      return b ? <b key={k}>{x}</b> : x;
    });
    if (l.li) return void items.push(<li key={n}>{text.length ? text : <br />}</li>);
    endList();
    out.push(<div key={n}>{text.length ? text : <br />}</div>);
  });
  endList();
  return out;
}

// Reads the editor back into Markdown. Anything that is not text, bold, italic or a list is dropped.
export function toMarkdown(root: Node): string {
  const out: Line[] = [];
  let c: Line | null = null;
  const line = (li = false) => { out.push((c = { li, r: [] })); return c; };
  const add = (t: string, b: boolean, i: boolean) => {
    const l = c ?? line(), p = l.r.at(-1);
    if (p && p.b === b && p.i === i) p.t += t;
    else l.r.push({ t, b, i });
  };
  const walk = (n: Node, b: boolean, i: boolean) => {
    if (n.nodeType === 3)
      return (n as Text).data.replace(/\u00a0/g, ' ').split('\n').forEach((t, k) => {
        if (k) { if (!c) line(); c = null; }
        if (t) add(t, b, i);
      });
    if (n.nodeType !== 1) return;
    const { tagName: tag, style } = n as HTMLElement;
    if (tag === 'BR') { if (!c) line(); c = null; return; }
    const { fontWeight: w, fontStyle: f } = style;
    b = w ? w === 'bold' || Number(w) >= 600 : b || /^(B|STRONG)$/.test(tag);
    i = f ? f === 'italic' : i || /^(I|EM)$/.test(tag);
    const block = /^(DIV|P|UL|OL|LI|H\d|BLOCKQUOTE)$/.test(tag);
    if (block && c?.r.length) c = null;
    if (tag === 'LI') line(true);
    n.childNodes.forEach((x) => walk(x, b, i));
    if (block) c = null;
  };
  root.childNodes.forEach((n) => walk(n, false, false));
  return out
    .map((l) => (l.li ? '- ' : '') + l.r.map(({ t, b, i }) => {
      const [, before, m, after] = t.match(/^(\s*)([^]*?)(\s*)$/)!, k = (b ? '**' : '') + (i ? '*' : '');
      return m ? before + k + m.replace(/[\\*]/g, '\\$&') + k + after : t;
    }).join(''))
    .join('\n')
    .replace(/^\s*\n|\s+$/g, '');
}
