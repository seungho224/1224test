import type { ApiRequest, ApiResponse } from './_lib/http.js';
import { sameOrigin } from './_lib/http.js';
import type { ImmediateNotice, NoteCategory } from '../src/types';

const categories: NoteCategory[] = ['announcements', 'rules', 'activities', 'other'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseNotice(value: unknown): ImmediateNotice | null {
  if (!isRecord(value) || typeof value.title !== 'string' || !value.title.trim()) return null;
  if (value.kind === 'note') {
    if (
      typeof value.category !== 'string' ||
      !categories.includes(value.category as NoteCategory) ||
      typeof value.content !== 'string' ||
      typeof value.authorName !== 'string' ||
      value.title.length > 100 ||
      value.content.length > 4000 ||
      value.authorName.length > 100
    ) {
      return null;
    }
    return {
      kind: 'note',
      title: value.title,
      category: value.category,
      content: value.content,
      authorName: value.authorName,
    };
  }
  if (
    value.kind === 'schedule' &&
    typeof value.startsAt === 'string' &&
    value.startsAt.length <= 40 &&
    typeof value.location === 'string' &&
    typeof value.description === 'string' &&
    value.title.length <= 100 &&
    value.location.length <= 100 &&
    value.description.length <= 1000 &&
    !Number.isNaN(Date.parse(value.startsAt))
  ) {
    return {
      kind: 'schedule',
      title: value.title,
      startsAt: value.startsAt,
      location: value.location,
      description: value.description,
    };
  }
  return null;
}

function formatKst(value: string): string {
  return new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul',
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(value));
}

function webhookUrl(): string {
  const value = process.env.DISCORD_WEBHOOK_URL;
  if (!value) throw new Error('DISCORD_WEBHOOK_URL is not configured.');
  const url = new URL(value);
  if (
    url.protocol !== 'https:' ||
    url.hostname !== 'discord.com' ||
    !url.pathname.startsWith('/api/webhooks/')
  ) {
    throw new Error('DISCORD_WEBHOOK_URL must be a Discord webhook URL.');
  }
  return url.toString();
}

function makeEmbed(notice: ImmediateNotice) {
  if (notice.kind === 'note') {
    return {
      title: notice.title,
      description: notice.content,
      color: 0x5865f2,
      fields: [
        { name: '카테고리', value: notice.category, inline: true },
        { name: '작성자', value: notice.authorName, inline: true },
      ],
      timestamp: new Date().toISOString(),
    };
  }

  return {
    title: notice.title,
    description: notice.description,
    color: 0x5865f2,
    fields: [
      { name: '시작 일시 (KST)', value: formatKst(notice.startsAt), inline: true },
      { name: '장소', value: notice.location, inline: true },
    ],
    timestamp: new Date().toISOString(),
  };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'POST 요청만 허용됩니다.' });
  }
  if (!sameOrigin(req)) return res.status(403).json({ error: '허용되지 않은 요청입니다.' });

  const notice = parseNotice(req.body);
  if (!notice) return res.status(400).json({ error: '전송할 콘텐츠가 올바르지 않습니다.' });

  let url: string;
  try {
    url = webhookUrl();
  } catch (error) {
    console.error('Discord webhook configuration is invalid.', error);
    return res.status(503).json({ error: 'Discord Webhook이 올바르게 설정되지 않았습니다.' });
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        embeds: [makeEmbed(notice)],
        allowed_mentions: { parse: [] },
      }),
    });
  } catch (error) {
    console.error('Discord webhook request failed.', error);
    return res.status(502).json({ error: 'Discord 서버에 연결하지 못했습니다.' });
  }

  if (!response.ok) {
    console.error(`Discord webhook returned HTTP ${response.status}.`);
    return res.status(502).json({ error: 'Discord 채널 전송에 실패했습니다.' });
  }
  return res.status(200).json({ ok: true });
}
