import { useState } from 'react';
import { AlertTriangle, CalendarDays, FileText } from 'lucide-react';
import { NoteManager } from './components/NoteManager';
import { ScheduleManager } from './components/ScheduleManager';

type Section = 'notes' | 'schedules';

export default function App() {
  const [section, setSection] = useState<Section>('notes');

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand text-white">
            <FileText size={21} />
          </div>
          <div>
            <h1 className="font-bold">동아리 운영 관리</h1>
            <p className="text-xs text-muted">콘텐츠 및 일정 대시보드</p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-7">
          <p className="text-sm font-semibold text-brand">CLUB WORKSPACE</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">콘텐츠와 일정을 관리하세요</h2>
          <p className="mt-2 text-sm text-muted">저장된 내용은 Discord 봇에서 즉시 조회할 수 있습니다.</p>
        </div>

        <div className="mb-6 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 shrink-0" size={18} />
          <p>로그인 없이 누구나 글·일정을 등록·수정·삭제하고 Discord로 즉시 전송할 수 있습니다. 링크 공유 범위에 유의해 주세요.</p>
        </div>

        <nav className="mb-6 flex gap-2" aria-label="관리 메뉴">
          <button
            className={`tab-button ${section === 'notes' ? 'active' : ''}`}
            onClick={() => setSection('notes')}
          >
            <FileText size={17} /> 글 관리
          </button>
          <button
            className={`tab-button ${section === 'schedules' ? 'active' : ''}`}
            onClick={() => setSection('schedules')}
          >
            <CalendarDays size={17} /> 일정 관리
          </button>
        </nav>

        {section === 'notes' ? <NoteManager /> : <ScheduleManager />}
      </div>
    </main>
  );
}
