import { SlashCommandBuilder } from 'discord.js';

export const clubCommand = {
  data: new SlashCommandBuilder()
    .setName('동아리')
    .setDescription('동아리 글과 일정을 관리합니다.')
    .addSubcommand((subcommand) =>
      subcommand.setName('글보기').setDescription('등록된 글을 확인합니다.'),
    )
    .addSubcommand((subcommand) =>
      subcommand
        .setName('일정보기')
        .setDescription('다가오는 동아리 일정을 확인합니다.')
        .addBooleanOption((option) =>
          option.setName('지난일정포함').setDescription('지난 일정도 포함합니다.'),
        ),
    ),
};
