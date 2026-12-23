import type { ClubNote, ClubSchedule, NoteCategory } from '../types';

type ApiError = { error?: string };

function isApiError(value: unknown): value is ApiError {
  return typeof value === 'object' && value !== null;
}

async function request<T>(action: string, values: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch('/api/club', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...values }),
  });

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error('서버 응답을 읽지 못했습니다.');
  }
  if (!response.ok) {
    const error =
      isApiError(result) && typeof result.error === 'string'
        ? result.error
        : '요청을 처리하지 못했습니다.';
    throw new Error(error);
  }
  return result as T;
}

export function listNotes(): Promise<ClubNote[]> {
  return request<ClubNote[]>('list-notes');
}

export function saveNote(input: {
  id?: string;
  category: NoteCategory;
  title: string;
  content: string;
  authorName: string;
}): Promise<ClubNote> {
  return request<ClubNote>('save-note', input);
}

export async function removeNote(id: string): Promise<void> {
  await request<{ deleted: true }>('delete-note', { id });
}

export function listSchedules(): Promise<ClubSchedule[]> {
  return request<ClubSchedule[]>('list-schedules');
}

export function saveSchedule(input: {
  id?: string;
  title: string;
  startsAt: string;
  location: string;
  description: string;
  resetNotifications: boolean;
}): Promise<ClubSchedule> {
  return request<ClubSchedule>('save-schedule', input);
}

export async function removeSchedule(id: string): Promise<void> {
  await request<{ deleted: true }>('delete-schedule', { id });
}
