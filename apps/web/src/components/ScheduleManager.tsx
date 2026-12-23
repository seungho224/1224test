import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, Pencil, Plus, Send, Trash2, X } from 'lucide-react';
import { removeSchedule, listSchedules, saveSchedule } from '../services/club';
import { sendImmediateNotice } from '../services/discord';
import type { ClubSchedule } from '../types';
import { formatKst, isoToKstInput, kstInputToIso } from '../utils/datetime';

const emptyForm = { title: '', startsAt: '', location: '', description: '' };

export function ScheduleManager() {
  const [schedules, setSchedules] = useState<ClubSchedule[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [notifyDiscord, setNotifyDiscord] = useState(false);
  const [resetNotifications, setResetNotifications] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setSchedules(await listSchedules());
  }, []);

  useEffect(() => {
    void refresh().catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : '일정 목록을 불러오지 못했습니다.');
    });
  }, [refresh]);

  function edit(schedule: ClubSchedule) {
    setEditingId(schedule.id);
    setForm({
      title: schedule.title,
      startsAt: isoToKstInput(schedule.starts_at),
      location: schedule.location,
      description: schedule.description,
    });
    setNotifyDiscord(false);
    setResetNotifications(false);
    setMessage('');
    setError('');
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
    setNotifyDiscord(false);
    setResetNotifications(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const startsAt = kstInputToIso(form.startsAt);
      const saved = await saveSchedule({
        ...(editingId ? { id: editingId } : {}),
        ...form,
        title: form.title.trim(),
        location: form.location.trim(),
        description: form.description.trim(),
        startsAt,
        resetNotifications,
      });
      resetForm();
      await refresh();

      if (notifyDiscord && !editingId) {
        try {
          await sendImmediateNotice(
            {
              kind: 'schedule',
              title: saved.title,
              startsAt: saved.starts_at,
              location: saved.location,
              description: saved.description,
            },
          );
          setMessage('일정을 저장하고 Discord 채널에 전송했습니다.');
        } catch (sendError) {
          setMessage(
            `일정은 저장했지만 Discord 전송은 실패했습니다: ${
              sendError instanceof Error ? sendError.message : '알 수 없는 오류'
            }`,
          );
        }
      } else {
        setMessage(editingId ? '일정을 수정했습니다.' : '일정을 등록했습니다.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '일정을 저장하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(schedule: ClubSchedule) {
    if (!window.confirm(`"${schedule.title}" 일정을 삭제할까요?`)) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await removeSchedule(schedule.id);
      if (editingId === schedule.id) resetForm();
      await refresh();
      setMessage('일정을 삭제했습니다.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '일정을 삭제하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
      <section className="panel p-5 sm:p-7">
        <div className="section-heading">
          <div className="icon-box"><CalendarDays size={20} /></div>
          <div>
            <h2 className="text-lg font-bold">{editingId ? '일정 수정' : '새 일정 등록'}</h2>
            <p className="text-sm text-muted">일시는 한국 표준시(KST) 기준입니다.</p>
          </div>
        </div>
        <form className="mt-6 space-y-4" onSubmit={submit}>
          <label className="form-label">
            제목
            <input
              className="form-input"
              maxLength={100}
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              required
            />
          </label>
          <label className="form-label">
            시작 일시 (KST)
            <input
              className="form-input"
              type="datetime-local"
              value={form.startsAt}
              onChange={(event) => setForm({ ...form, startsAt: event.target.value })}
              required
            />
          </label>
          <label className="form-label">
            장소
            <input
              className="form-input"
              maxLength={100}
              value={form.location}
              onChange={(event) => setForm({ ...form, location: event.target.value })}
              required
            />
          </label>
          <label className="form-label">
            설명
            <textarea
              className="form-input min-h-32 resize-y"
              maxLength={1000}
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              required
            />
          </label>
          {!editingId ? (
            <label className="check-row">
              <input
                type="checkbox"
                checked={notifyDiscord}
                onChange={(event) => setNotifyDiscord(event.target.checked)}
              />
              <span><Send size={16} /> 디스코드 채널에 바로 알리기</span>
            </label>
          ) : (
            <label className="check-row">
              <input
                type="checkbox"
                checked={resetNotifications}
                onChange={(event) => setResetNotifications(event.target.checked)}
              />
              <span>수정 시 1일 전·1시간 전 알림 플래그 초기화</span>
            </label>
          )}
          {error && <p className="status-error">{error}</p>}
          {message && <p className="status-message">{message}</p>}
          <div className="flex gap-3">
            <button className="button-primary" disabled={busy}>
              <Plus size={17} /> {busy ? '저장 중...' : editingId ? '수정 저장' : '일정 등록'}
            </button>
            {editingId && (
              <button type="button" className="button-secondary" onClick={resetForm}>
                <X size={17} /> 취소
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="panel p-5 sm:p-7">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold">등록된 일정</h2>
            <p className="text-sm text-muted">가까운 일정부터 {schedules.length}개</p>
          </div>
          <CalendarDays className="text-brand" size={20} />
        </div>
        <div className="space-y-3">
          {schedules.length === 0 && <p className="empty-state">등록된 일정이 없습니다.</p>}
          {schedules.map((schedule) => (
            <article key={schedule.id} className="list-card">
              <div className="min-w-0">
                <p className="mb-1 text-xs font-semibold text-brand">{formatKst(schedule.starts_at)}</p>
                <h3 className="truncate font-semibold">{schedule.title}</h3>
                <p className="mt-1 truncate text-xs text-muted">{schedule.location}</p>
                <p className="mt-1 text-xs text-muted">
                  알림: {schedule.notified_1d ? '1일 전 완료' : '1일 전 대기'} · {schedule.notified_1h ? '1시간 전 완료' : '1시간 전 대기'}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button className="icon-button" aria-label="일정 수정" onClick={() => edit(schedule)}><Pencil size={17} /></button>
                <button className="icon-button danger" aria-label="일정 삭제" disabled={busy} onClick={() => void remove(schedule)}><Trash2 size={17} /></button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
