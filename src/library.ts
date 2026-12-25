import type { Tables } from './database.types';
import { supabase } from './supabase';

export type Source = Tables<'sources'>;
export type Note = Tables<'notes'>;
export type Library = { sources: Source[]; notes: Note[] };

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
  const [sources, notes] = await Promise.all([
    readAll((a, b) => supabase.from('sources').select().order('created_at', newest).order('id').range(a, b)),
    readAll((a, b) => supabase.from('notes').select().order('created_at', newest).order('id').range(a, b)),
  ]);
  return { sources, notes };
}

export const countNotes = (n: number) => (n === 1 ? '1 note' : `${n} notes`);
