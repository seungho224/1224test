import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { clubCommand } from './src/commands/club.js';

const token = process.env.DISCORD_TOKEN?.trim();
const clientId = process.env.DISCORD_CLIENT_ID?.trim();
const guildId = process.env.DISCORD_GUILD_ID?.trim();

if (!token || !clientId) {
  throw new Error('DISCORD_TOKEN과 DISCORD_CLIENT_ID를 환경 변수에 설정해 주세요.');
}

const rest = new REST({ version: '10' }).setToken(token);
const route = guildId
  ? Routes.applicationGuildCommands(clientId, guildId)
  : Routes.applicationCommands(clientId);

try {
  await rest.put(route, { body: [clubCommand.data.toJSON()] });
  console.log(guildId ? '서버 슬래시 커맨드를 등록했습니다.' : '전역 슬래시 커맨드를 등록했습니다.');
} catch (error) {
  console.error('슬래시 커맨드 등록에 실패했습니다.', error);
  process.exitCode = 1;
}
