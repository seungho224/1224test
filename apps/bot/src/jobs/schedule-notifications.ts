import {
  EmbedBuilder,
  type Client,
  type TextChannel,
} from 'discord.js';
import cron from 'node-cron';
import { config } from '../config.js';
import {
  claimScheduleNotification,
  listSchedulesForNotification,
  releaseScheduleNotification,
} from '../services/schedules.js';
import type { ClubSchedule } from '../types/database.js';
import { formatKstDateTime } from '../utils/date-time.js';

async function sendScheduleAlert(
  channel: TextChannel,
  schedule: ClubSchedule,
  kind: '1d' | '1h',
): Promise<void> {
  const embed = new EmbedBuilder()
    .setTitle(kind === '1d' ? '내일 동아리 일정 알림' : '1시간 후 동아리 일정 알림')
    .setDescription(
      `**${schedule.title}**\n` +
        `**일시:** ${formatKstDateTime(schedule.starts_at)}\n` +
        `**장소:** ${schedule.location}\n` +
        schedule.description,
    )
    .setColor(kind === '1d' ? 0x5865f2 : 0xed4245);

  await channel.send({ embeds: [embed] });
}

async function processNotification(
  channel: TextChannel,
  schedule: ClubSchedule,
  kind: '1d' | '1h',
): Promise<void> {
  if (!(await claimScheduleNotification(schedule.id, kind))) return;

  try {
    await sendScheduleAlert(channel, schedule, kind);
  } catch (sendError) {
    try {
      await releaseScheduleNotification(schedule.id, kind);
    } catch (releaseError) {
      console.error(
        `일정 ${schedule.id} 알림 전송과 상태 복구가 모두 실패했습니다.`,
        { sendError, releaseError },
      );
      return;
    }
    throw sendError;
  }
}

export function startScheduleNotifications(client: Client<true>): void {
  cron.schedule(
    '* * * * *',
    async () => {
      try {
        const channel = await client.channels.fetch(config.alertChannelId);
        if (!channel?.isTextBased() || !('send' in channel)) {
          throw new Error('ALERT_CHANNEL_ID가 메시지를 보낼 수 있는 채널을 가리키지 않습니다.');
        }
        const textChannel = channel as TextChannel;
        const now = new Date();

        for (const kind of ['1d', '1h'] as const) {
          const schedules = await listSchedulesForNotification(kind, now);
          for (const schedule of schedules) {
            try {
              await processNotification(textChannel, schedule, kind);
            } catch (error) {
              console.error(`${kind} 일정 알림 전송에 실패했습니다. 일정 ID: ${schedule.id}`, error);
            }
          }
        }
      } catch (error) {
        console.error('일정 알림 작업을 실행하지 못했습니다.', error);
      }
    },
    { timezone: config.timezone },
  );
}
