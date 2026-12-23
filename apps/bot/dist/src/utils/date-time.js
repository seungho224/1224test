export function formatKstDateTime(value) {
    return new Intl.DateTimeFormat('ko-KR', {
        timeZone: 'Asia/Seoul',
        dateStyle: 'long',
        timeStyle: 'short',
    }).format(typeof value === 'string' ? new Date(value) : value);
}
