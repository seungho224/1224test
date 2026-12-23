import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { FileText, Pencil, Plus, Send, Trash2, X } from 'lucide-react';
import { removeNote, listNotes, saveNote } from '../services/club';
import { sendImmediateNotice } from '../services/discord';
import { noteCategories, type ClubNote, type NoteCategory } from '../types';

const emptyForm = {
  category: 'announcements' as NoteCategory,
  title: '',
  content: '',
  authorName: '',
};

export function NoteManager() {
  const [notes, setNotes] = useState<ClubNote[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [notifyDiscord, setNotifyDiscord] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setNotes(await listNotes());
  }, []);

  useEffect(() => {
    void refresh().catch((reason: unknown) => {
      setError(reason instanceof Error ? reason.message : '글 목록을 불러오지 못했습니다.');
    });
  }, [refresh]);

  function edit(note: ClubNote) {
    setEditingId(note.id);
    setForm({
      category: note.category,
      title: note.title,
      content: note.content,
      authorName: note.author_name,
    });
    setNotifyDiscord(false);
    setMessage('');
    setError('');
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
    setNotifyDiscord(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const saved = await saveNote({
        ...(editingId ? { id: editingId } : {}),
        ...form,
        title: form.title.trim(),
        content: form.content,
        authorName: form.authorName.trim(),
      });
      resetForm();
      await refresh();

      if (notifyDiscord && !editingId) {
        try {
          await sendImmediateNotice(
            {
              kind: 'note',
              title: saved.title,
              category: noteCategories.find((item) => item.value === saved.category)?.label ?? '기타',
              content: saved.content,
              authorName: saved.author_name,
            },
          );
          setMessage('글을 저장하고 Discord 채널에 전송했습니다.');
        } catch (sendError) {
          setMessage(
            `글은 저장했지만 Discord 전송은 실패했습니다: ${
              sendError instanceof Error ? sendError.message : '알 수 없는 오류'
            }`,
          );
        }
      } else {
        setMessage(editingId ? '글을 수정했습니다.' : '글을 등록했습니다.');
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '글을 저장하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(note: ClubNote) {
    if (!window.confirm(`"${note.title}" 글을 삭제할까요?`)) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await removeNote(note.id);
      if (editingId === note.id) resetForm();
      await refresh();
      setMessage('글을 삭제했습니다.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '글을 삭제하지 못했습니다.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
      <section className="panel p-5 sm:p-7">
        <div className="section-heading">
          <div className="icon-box"><FileText size={20} /></div>
          <div>
            <h2 className="text-lg font-bold">{editingId ? '글 수정' : '새 글 등록'}</h2>
            <p className="text-sm text-muted">마크다운과 줄바꿈은 입력한 그대로 저장됩니다.</p>
          </div>
        </div>
        <form className="mt-6 space-y-4" onSubmit={submit}>
          <label className="form-label">
            카테고리
            <select
              className="form-input"
              value={form.category}
              onChange={(event) => setForm({ ...form, category: event.target.value as NoteCategory })}
            >
              {noteCategories.map((category) => (
                <option key={category.value} value={category.value}>{category.label}</option>
              ))}
            </select>
          </label>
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
            본문
            <textarea
              className="form-input min-h-56 resize-y font-mono text-sm leading-6"
              maxLength={4000}
              value={form.content}
              onChange={(event) => setForm({ ...form, content: event.target.value })}
              required
            />
          </label>
          <label className="form-label">
            작성자 표시 이름
            <input
              className="form-input"
              maxLength={100}
              value={form.authorName}
              onChange={(event) => setForm({ ...form, authorName: event.target.value })}
              required
            />
          </label>
          {!editingId && (
            <label className="check-row">
              <input
                type="checkbox"
                checked={notifyDiscord}
                onChange={(event) => setNotifyDiscord(event.target.checked)}
              />
              <span><Send size={16} /> 디스코드 채널에 바로 알리기</span>
            </label>
          )}
          {error && <p className="status-error">{error}</p>}
          {message && <p className="status-message">{message}</p>}
          <div className="flex gap-3">
            <button className="button-primary" disabled={busy}>
              <Plus size={17} /> {busy ? '저장 중...' : editingId ? '수정 저장' : '글 등록'}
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
            <h2 className="text-lg font-bold">등록된 글</h2>
            <p className="text-sm text-muted">최근 {notes.length}개</p>
          </div>
          <FileText className="text-brand" size={20} />
        </div>
        <div className="space-y-3">
          {notes.length === 0 && <p className="empty-state">등록된 글이 없습니다.</p>}
          {notes.map((note) => (
            <article key={note.id} className="list-card">
              <div className="min-w-0">
                <p className="mb-1 text-xs font-semibold text-brand">
                  {noteCategories.find((category) => category.value === note.category)?.label}
                </p>
                <h3 className="truncate font-semibold">{note.title}</h3>
                <p className="mt-1 text-xs text-muted">{note.author_name} · {new Date(note.created_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button className="icon-button" aria-label="글 수정" onClick={() => edit(note)}><Pencil size={17} /></button>
                <button className="icon-button danger" aria-label="글 삭제" disabled={busy} onClick={() => void remove(note)}><Trash2 size={17} /></button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
