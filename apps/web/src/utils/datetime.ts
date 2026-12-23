export function kstInputToIso(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) {
    throw new Error('시작 일시를 입력해 주세요.');
  }
  const [date, time] = value.split('T');
  const parsed = new Date(`${date}T${time}:00+09:00`);
  const [year, month, day] = date!.split('-').map(Number);
  const [hour, minute] = time!.split(':').map(Number);
  const check = new Date(Date.UTC(year!, month! - 1, day!, hour!, minute!));
  if (
    Number.isNaN(parsed.getTime()) ||
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month! - 1 ||
    check.getUTCDate() !== day ||
    hour! > 23 ||
    minute! > 59
  ) {
    throw new Error('유효하지 않은 날짜 또는 시간입니다.');
  }
  if (parsed.getTime() <= Date.now()) {
    throw new Error('지난 시각은 일정으로 등록할 수 없습니다.');
  }
  return parsed.toISOString();
}

export function isoToKstInput(value: string): string {
  return new Date(new Date(value).getTime() + 9 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 16);
}

export function formatKst(value: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}
