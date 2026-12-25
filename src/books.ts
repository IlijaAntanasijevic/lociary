// Looks a book up by title in Open Library, a free public book database.
import { has, same, words } from './search';

export type Book = { title: string; author: string; cover: number | null };
type Found = { title?: string; cover_i?: number };
export type Doc = Found & { key?: string; author_name?: string[]; editions?: { docs?: Found[] } };

export const coverUrl = (id: number) => `https://covers.openlibrary.org/b/id/${id}-M.jpg?default=false`;

export const fits = (b: Pick<Book, 'title' | 'author'>, ws: string[]) => has(`${b.title} ${b.author}`, ws);

// The database lists the same book many times and names it in its first language.
// Takes the title in the language that was typed, and shows each book once.
export function pickBooks(docs: Doc[], typed: string): Book[] {
  const ws = words(typed), books: Book[] = [], seen = new Set<string>();
  for (const d of docs) {
    if (d.key && seen.has(d.key)) continue;
    if (d.key) seen.add(d.key);
    const edition = d.editions?.docs?.[0], authors = d.author_name ?? [];
    const from = [d, edition].find((x) => x?.title && has(`${x.title} ${authors.join(' ')}`, ws)) ?? d;
    const title = (from.title ?? '').replace(/[\s.,:;/]+$/, '');
    if (!title) continue;
    const book = { title, author: authors.slice(0, 2).join(', '), cover: from.cover_i ?? d.cover_i ?? null };
    const twin = books.find((b) => same(b.title, title) && (!book.author || same(b.author.split(', ')[0]!, authors[0]!)));
    if (twin) twin.cover ??= book.cover;
    else books.push(book);
  }
  return books.filter((b) => fits(b, ws)).slice(0, 5);
}

// Two light questions at once, because the database chokes on both in one: whole words together with
// the title in every language, and a last word that is not finished yet. One answer is enough, and
// the first one is shown right away, because either can take seconds.
export async function findBooks(typed: string, signal: AbortSignal, show: (books: Book[]) => void): Promise<Book[]> {
  const q = typed.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).join(' '); // other signs are commands there
  if (!q) return [];
  const until = AbortSignal.any([signal, AbortSignal.timeout(8000)]);
  const ask = async (words: string, fields = ''): Promise<Doc[]> => {
    const params = new URLSearchParams({ q: words, limit: '10', fields: `key,title,author_name,cover_i${fields}` });
    const answer = await fetch(`https://openlibrary.org/search.json?${params}`, { signal: until, referrerPolicy: 'no-referrer' });
    if (!answer.ok) throw new Error(`Open Library: ${answer.status}`);
    return (await answer.json()).docs ?? [];
  };
  const got: Doc[][] = [];
  const answers = await Promise.allSettled([ask(q, ',editions,editions.title,editions.cover_i'), ask(`${q}*`)].map(async (answer, i) => {
    got[i] = await answer;
    if (!signal.aborted) show(pickBooks(got.flat(), typed));
  }));
  if (answers.every((a) => a.status === 'rejected')) throw new Error('Open Library does not answer');
  return pickBooks(got.flat(), typed);
}
