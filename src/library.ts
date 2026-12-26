import type { Tables, TablesInsert } from './database.types';
import { supabase } from './supabase';

export type Source = Tables<'sources'>;
export type Note = Tables<'notes'>;
export type Chapter = Tables<'chapters'>;
export type Library = { sources: Source[]; chapters: Chapter[]; notes: Note[] };

type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

// Supabase returns at most 1000 rows per request, silently. Reads on until a page comes back empty.
export async function readAll<T>(page: (from: number, to: number) => Page<T>, size = 1000): Promise<T[]> {
  const all: T[] = [];
  for (;;) {
    const { data, error } = await page(all.length, all.length + size - 1);
    if (error) throw new Error(error.message);
    if (!data?.length) return all;
    all.push(...data);
  }
}

export async function loadLibrary(): Promise<Library> {
  const newest = { ascending: false };
  const [sources, chapters, notes] = await Promise.all([
    readAll((a, b) => supabase.from('sources').select().order('created_at', newest).order('id').range(a, b)),
    readAll((a, b) => supabase.from('chapters').select().order('created_at', newest).order('id').range(a, b)),
    readAll((a, b) => supabase.from('notes').select().order('created_at', newest).order('id').range(a, b)),
  ]);
  return { sources, chapters, notes };
}

// Upsert, so that saving again after a lost answer changes the same row instead of adding another.
export async function saveSource(source: TablesInsert<'sources'>): Promise<Source> {
  const { data, error } = await supabase.from('sources').upsert(source).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function saveChapter(chapter: TablesInsert<'chapters'>): Promise<Chapter> {
  const { data, error } = await supabase.from('chapters').upsert(chapter).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function saveNote(note: TablesInsert<'notes'>): Promise<Note> {
  const { data, error } = await supabase.from('notes').upsert(note).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function starNote(id: string, starred: boolean) {
  const { error } = await supabase.from('notes').update({ starred }).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteNote(id: string) {
  const { error } = await supabase.from('notes').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function deleteChapter(id: string) {
  const { error } = await supabase.from('chapters').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

// Together with its chapters and notes.
export async function deleteSource(source: string) {
  const { error } = await supabase.rpc('delete_source', { source });
  if (error) throw new Error(error.message);
}

export async function mergeSource(source: string, target: string) {
  const { error } = await supabase.rpc('merge_source', { source, target });
  if (error) throw new Error(error.message);
}

export const chaptersOf = (l: Library, sourceId: string) =>
  l.chapters.filter((c) => c.source_id === sourceId).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

// Replaces a row in place, or puts a new one first: lists are ordered newest first.
export const put = <T extends { id: string }>(list: T[], row: T) =>
  list.some((x) => x.id === row.id) ? list.map((x) => (x.id === row.id ? row : x)) : [row, ...list];

// "26" or "26–29"
export const pagesOf = (n: Pick<Note, 'page' | 'page_to'>) => [n.page, n.page_to].filter(Boolean).join('–');

export const position = (n: Note) => n.page ?? n.seconds ?? Infinity;
export const byPosition = (a: Note, b: Note) => position(a) - position(b) || a.created_at.localeCompare(b.created_at);

export const countNotes = (n: number) => (n === 1 ? '1 note' : `${n} notes`);
export function countStarred(notes: Note[]) {
  const starred = notes.filter((n) => n.starred).length;
  return countNotes(notes.length) + (starred ? `, ${starred} starred` : '');
}
