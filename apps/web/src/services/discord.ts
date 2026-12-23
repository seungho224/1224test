import type { ImmediateNotice } from '../types';

export async function sendImmediateNotice(
  notice: ImmediateNotice,
): Promise<void> {
  const response = await fetch('/api/discord', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(notice),
  });

  if (!response.ok) {
    let result: unknown;
    try {
      result = await response.json();
    } catch {
      throw new Error('Discord 서버의 응답을 읽지 못했습니다.');
    }
    const message =
      typeof result === 'object' &&
      result !== null &&
      'error' in result &&
      typeof result.error === 'string'
        ? result.error
        : 'Discord 채널 전송에 실패했습니다.';
    throw new Error(message);
  }
}
