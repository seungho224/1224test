import { createClient } from '@supabase/supabase-js';
import type { ClubNote, ClubSchedule, Database, NoteCategory } from '../src/types';
import type { ApiRequest, ApiResponse } from './_lib/http.js';
import { isRecord, sameOrigin } from './_lib/http.js';

const categories: NoteCategory[] = ['announcements', 'rules', 'activities', 'other'];
const noteColumns = 'id, category, title, content, author_id, author_name, created_at';
const scheduleColumns =
  'id, title, starts_at, location, description, created_by, created_by_name, notified_1d, notified_1h, created_at';

function serviceClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase server credentials are not configured.');
  return createClient<Database>(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function requiredString(
  body: Record<string, unknown>,
  key: string,
  maxLength: number,
): string | null {
  const value = body[key];
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) return null;
  return value;
}

function validId(value: unknown): value is string {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function isCategory(value: unknown): value is NoteCategory {
  return typeof value === 'string' && categories.includes(value as NoteCategory);
}

async function listNotes(client: ReturnType<typeof serviceClient>, res: ApiResponse) {
  const { data, error } = await client
    .from('club_notes')
    .select(noteColumns)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) {
    console.error('Could not list club notes.', error);
    return res.status(500).json({ error: '글 목록을 불러오지 못했습니다.' });
  }
  return res.status(200).json(data satisfies ClubNote[]);
}

async function listSchedules(client: ReturnType<typeof serviceClient>, res: ApiResponse) {
  const { data, error } = await client
    .from('club_schedules')
    .select(scheduleColumns)
    .order('starts_at', { ascending: true })
    .limit(100);
  if (error) {
    console.error('Could not list club schedules.', error);
    return res.status(500).json({ error: '일정 목록을 불러오지 못했습니다.' });
  }
  return res.status(200).json(data satisfies ClubSchedule[]);
}

async function saveNote(
  client: ReturnType<typeof serviceClient>,
  body: Record<string, unknown>,
  res: ApiResponse,
) {
  const title = requiredString(body, 'title', 100);
  const content = requiredString(body, 'content', 4000);
  const authorName = requiredString(body, 'authorName', 100);
  if (!title || !content || !authorName || !isCategory(body.category)) {
    return res.status(400).json({ error: '글 입력값을 확인해 주세요.' });
  }

  const result = validId(body.id)
    ? await client
        .from('club_notes')
        .update({ title, content, author_name: authorName, category: body.category })
        .eq('id', body.id)
        .select(noteColumns)
        .maybeSingle()
    : await client
        .from('club_notes')
        .insert({
          title,
          content,
          author_name: authorName,
          category: body.category,
          author_id: 'web-admin',
        })
        .select(noteColumns)
        .single();

  if (result.error) {
    console.error('Could not save club note.', result.error);
    return res.status(500).json({ error: '글을 저장하지 못했습니다.' });
  }
  if (!result.data) return res.status(404).json({ error: '수정할 글을 찾지 못했습니다.' });
  return res.status(200).json(result.data satisfies ClubNote);
}

async function saveSchedule(
  client: ReturnType<typeof serviceClient>,
  body: Record<string, unknown>,
  res: ApiResponse,
) {
  const title = requiredString(body, 'title', 100);
  const startsAt = requiredString(body, 'startsAt', 40);
  const location = requiredString(body, 'location', 100);
  const description = requiredString(body, 'description', 1000);
  if (
    !title ||
    !startsAt ||
    !location ||
    !description ||
    Number.isNaN(Date.parse(startsAt)) ||
    typeof body.resetNotifications !== 'boolean'
  ) {
    return res.status(400).json({ error: '일정 입력값을 확인해 주세요.' });
  }

  const update = {
    title,
    starts_at: new Date(startsAt).toISOString(),
    location,
    description,
    ...(body.resetNotifications ? { notified_1d: false, notified_1h: false } : {}),
  };
  const result = validId(body.id)
    ? await client
        .from('club_schedules')
        .update(update)
        .eq('id', body.id)
        .select(scheduleColumns)
        .maybeSingle()
    : await client
        .from('club_schedules')
        .insert({
          title: update.title,
          starts_at: update.starts_at,
          location: update.location,
          description: update.description,
          created_by: 'web-admin',
          created_by_name: '웹 운영진',
        })
        .select(scheduleColumns)
        .single();

  if (result.error) {
    console.error('Could not save club schedule.', result.error);
    return res.status(500).json({ error: '일정을 저장하지 못했습니다.' });
  }
  if (!result.data) return res.status(404).json({ error: '수정할 일정을 찾지 못했습니다.' });
  return res.status(200).json(result.data satisfies ClubSchedule);
}

async function deleteRecord(
  client: ReturnType<typeof serviceClient>,
  table: 'club_notes' | 'club_schedules',
  id: unknown,
  res: ApiResponse,
) {
  if (!validId(id)) return res.status(400).json({ error: '삭제할 항목 ID가 올바르지 않습니다.' });
  const { count, error } = await client.from(table).delete({ count: 'exact' }).eq('id', id);
  if (error) {
    console.error(`Could not delete record from ${table}.`, error);
    return res.status(500).json({ error: '항목을 삭제하지 못했습니다.' });
  }
  if (count === 0) return res.status(404).json({ error: '삭제할 항목을 찾지 못했습니다.' });
  return res.status(200).json({ deleted: true });
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'POST 요청만 허용됩니다.' });
  }
  if (!sameOrigin(req)) return res.status(403).json({ error: '허용되지 않은 요청입니다.' });
  if (!isRecord(req.body) || typeof req.body.action !== 'string') {
    return res.status(400).json({ error: '요청 형식이 올바르지 않습니다.' });
  }

  try {
    const client = serviceClient();
    switch (req.body.action) {
      case 'list-notes':
        return await listNotes(client, res);
      case 'list-schedules':
        return await listSchedules(client, res);
      case 'save-note':
        return await saveNote(client, req.body, res);
      case 'save-schedule':
        return await saveSchedule(client, req.body, res);
      case 'delete-note':
        return await deleteRecord(client, 'club_notes', req.body.id, res);
      case 'delete-schedule':
        return await deleteRecord(client, 'club_schedules', req.body.id, res);
      default:
        return res.status(400).json({ error: '지원하지 않는 작업입니다.' });
    }
  } catch (error) {
    console.error('Club API failed.', error);
    return res.status(503).json({ error: '데이터베이스에 연결하지 못했습니다.' });
  }
}
