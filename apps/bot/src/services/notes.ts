import { supabase } from './supabase.js';
import type { ClubNote, NoteCategory } from '../types/database.js';

const noteColumns = 'id, category, title, content, author_id, author_name, created_at';

export async function listNotes(category?: NoteCategory): Promise<ClubNote[]> {
  let query = supabase
    .from('club_notes')
    .select(noteColumns)
    .order('created_at', { ascending: false })
    .limit(25);

  if (category) query = query.eq('category', category);

  const { data, error } = await query;
  if (error) throw new Error(`글 목록을 불러오지 못했습니다: ${error.message}`);
  return data;
}

export async function getNote(id: string): Promise<ClubNote | null> {
  const { data, error } = await supabase
    .from('club_notes')
    .select(noteColumns)
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(`글을 불러오지 못했습니다: ${error.message}`);
  return data;
}
