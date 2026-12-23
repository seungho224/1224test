import { Client, Events, GatewayIntentBits, MessageFlags, } from 'discord.js';
import { clubCommand } from './commands/club.js';
import { config } from './config.js';
import { handleClubCommand, handleClubInteraction } from './interactions/club.js';
import { startScheduleNotifications } from './jobs/schedule-notifications.js';
const client = new Client({
    intents: [GatewayIntentBits.Guilds],
});
client.once(Events.ClientReady, (readyClient) => {
    console.log(`로그인 완료: ${readyClient.user.tag}`);
    startScheduleNotifications(readyClient);
});
client.on(Events.InteractionCreate, async (interaction) => {
    try {
        if (interaction.isChatInputCommand() && interaction.commandName === clubCommand.data.name) {
            await handleClubCommand(interaction);
            return;
        }
        await handleClubInteraction(interaction);
    }
    catch (error) {
        console.error('Discord 인터랙션 처리 중 오류가 발생했습니다.', error);
        const message = error instanceof Error ? error.message : '요청을 처리하는 중 알 수 없는 오류가 발생했습니다.';
        if (interaction.isRepliable()) {
            if (interaction.deferred || interaction.replied) {
                await interaction
                    .followUp({ content: message, flags: MessageFlags.Ephemeral })
                    .catch((replyError) => {
                    console.error('인터랙션 오류 응답 전송에 실패했습니다.', replyError);
                });
            }
            else {
                await interaction
                    .reply({ content: message, flags: MessageFlags.Ephemeral })
                    .catch((replyError) => {
                    console.error('인터랙션 오류 응답 전송에 실패했습니다.', replyError);
                });
            }
        }
    }
});
client.on(Events.Error, (error) => {
    console.error('Discord 클라이언트 오류가 발생했습니다.', error);
});
await client.login(config.discordToken);
