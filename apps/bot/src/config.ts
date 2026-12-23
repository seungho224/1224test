import 'dotenv/config';

function requiredEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`필수 환경 변수 ${name}이(가) 설정되지 않았습니다.`);
  }
  return value;
}

export const config = {
  discordToken: requiredEnv('DISCORD_TOKEN'),
  supabaseUrl: requiredEnv('SUPABASE_URL'),
  supabaseServiceRoleKey: requiredEnv('SUPABASE_SERVICE_ROLE_KEY'),
  alertChannelId: requiredEnv('ALERT_CHANNEL_ID'),
  timezone: 'Asia/Seoul',
} as const;
