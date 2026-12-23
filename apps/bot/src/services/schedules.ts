import { supabase } from './supabase.js';
import type { ClubSchedule } from '../types/database.js';

const scheduleColumns =
  'id, title, starts_at, location, description, created_by, created_by_name, notified_1d, notified_1h, created_at';

export async function listSchedules(includePast: boolean): Promise<ClubSchedule[]> {
  let query = supabase
    .from('club_schedules')
    .select(scheduleColumns)
    .order('starts_at', { ascending: true })
    .limit(10);

  if (!includePast) query = query.gte('starts_at', new Date().toISOString());

  const { data, error } = await query;
  if (error) throw new Error(`일정 목록을 불러오지 못했습니다: ${error.message}`);
  return data;
}

export async function listSchedulesForNotification(
  kind: '1d' | '1h',
  now: Date,
): Promise<ClubSchedule[]> {
  const intervalMs = (kind === '1d' ? 24 : 1) * 60 * 60 * 1000;
  const earliest = new Date(now.getTime() + (kind === '1d' ? 1 : 0) * 60 * 60 * 1000);
  const latest = new Date(now.getTime() + intervalMs);
  const flag = kind === '1d' ? 'notified_1d' : 'notified_1h';

  const query = supabase
    .from('club_schedules')
    .select(scheduleColumns)
    .gt('starts_at', earliest.toISOString())
    .lte('starts_at', latest.toISOString())
    .eq(flag, false)
    .order('starts_at', { ascending: true });

  const { data, error } = await query;
  if (error) throw new Error(`알림 대상 일정을 불러오지 못했습니다: ${error.message}`);
  return data.filter(
    (schedule) => Date.parse(schedule.created_at) <= Date.parse(schedule.starts_at) - intervalMs,
  );
}

export async function claimScheduleNotification(
  id: string,
  kind: '1d' | '1h',
): Promise<boolean> {
  const result =
    kind === '1d'
      ? await supabase
          .from('club_schedules')
          .update({ notified_1d: true })
          .eq('id', id)
          .eq('notified_1d', false)
          .select('id')
          .maybeSingle()
      : await supabase
          .from('club_schedules')
          .update({ notified_1h: true })
          .eq('id', id)
          .eq('notified_1h', false)
          .select('id')
          .maybeSingle();

  if (result.error) throw new Error(`일정 알림 선점에 실패했습니다: ${result.error.message}`);
  return result.data !== null;
}

export async function releaseScheduleNotification(
  id: string,
  kind: '1d' | '1h',
): Promise<void> {
  const result =
    kind === '1d'
      ? await supabase
          .from('club_schedules')
          .update({ notified_1d: false })
          .eq('id', id)
      : await supabase
          .from('club_schedules')
          .update({ notified_1h: false })
          .eq('id', id);

  if (result.error) {
    throw new Error(`실패한 일정 알림 상태 복구에 실패했습니다: ${result.error.message}`);
  }
}
