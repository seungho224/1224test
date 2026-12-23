import {
  ActionRowBuilder,
  EmbedBuilder,
  MessageFlags,
  StringSelectMenuBuilder,
  type ChatInputCommandInteraction,
  type Interaction,
  type StringSelectMenuInteraction,
} from 'discord.js';
import { getNote, listNotes } from '../services/notes.js';
import { listSchedules } from '../services/schedules.js';
import type { ClubNote, NoteCategory } from '../types/database.js';
import { formatKstDateTime } from '../utils/date-time.js';

const categories: { value: NoteCategory; label: string }[] = [
  { value: 'announcements', label: '공지사항' },
  { value: 'rules', label: '회칙' },
  { value: 'activities', label: '활동자료' },
  { value: 'other', label: '기타' },
];

const categoryLabel = (value: NoteCategory): string =>
  categories.find((category) => category.value === value)?.label ?? '기타';

export async function handleClubCommand(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const subcommand = interaction.options.getSubcommand();

  if (subcommand === '글보기') {
    const select = new StringSelectMenuBuilder()
      .setCustomId('club:note:view:category')
      .setPlaceholder('확인할 카테고리를 선택하세요')
      .addOptions(
        { label: '전체 카테고리', value: 'all' },
        ...categories,
      );

    await interaction.reply({
      content: '글 카테고리를 선택해 주세요.',
      components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select)],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (subcommand === '일정보기') {
    const includePast = interaction.options.getBoolean('지난일정포함') ?? false;
    const schedules = await listSchedules(includePast);
    const embed = new EmbedBuilder()
      .setTitle(includePast ? '동아리 일정 전체' : '다가오는 동아리 일정')
      .setColor(0x5865f2)
      .setTimestamp(new Date());

    if (schedules.length === 0) {
      embed.setDescription('표시할 일정이 없습니다.');
    } else {
      embed.addFields(
        schedules.map((schedule) => ({
          name: schedule.title,
          value:
            `**일시:** ${formatKstDateTime(schedule.starts_at)}\n` +
            `**장소:** ${schedule.location}\n` +
            schedule.description.slice(0, 250),
        })),
      );
    }

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }
}

function noteEmbed(note: ClubNote): EmbedBuilder {
  return new EmbedBuilder()
    .setTitle(note.title)
    .setDescription(note.content)
    .setColor(0x5865f2)
    .addFields(
      { name: '카테고리', value: categoryLabel(note.category), inline: true },
      { name: '작성자', value: note.author_name, inline: true },
    )
    .setFooter({ text: '작성일' })
    .setTimestamp(new Date(note.created_at));
}

async function showNotes(
  interaction: StringSelectMenuInteraction,
  category: NoteCategory | 'all',
): Promise<void> {
  const notes = await listNotes(category === 'all' ? undefined : category);
  if (notes.length === 0) {
    await interaction.update({
      content: '해당 카테고리에 등록된 글이 없습니다.',
      components: [],
    });
    return;
  }

  const select = new StringSelectMenuBuilder()
    .setCustomId('club:note:view:item')
    .setPlaceholder('확인할 글을 선택하세요')
    .addOptions(
      notes.map((note) => ({
        label: note.title.slice(0, 100),
        description: `${categoryLabel(note.category)} · ${note.author_name}`.slice(0, 100),
        value: note.id,
      })),
    );

  await interaction.update({
    content: `글 목록입니다. (최신 ${notes.length}개)`,
    components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select)],
  });
}

export async function handleClubInteraction(interaction: Interaction): Promise<void> {
  if (interaction.isStringSelectMenu()) {
    if (interaction.customId === 'club:note:view:category') {
      const selected = interaction.values[0];
      if (selected === 'all') {
        await showNotes(interaction, selected);
        return;
      }
      const category = categories.find((item) => item.value === selected);
      if (!category) throw new Error('알 수 없는 글 카테고리입니다.');
      await showNotes(interaction, category.value);
      return;
    }

    if (interaction.customId === 'club:note:view:item') {
      const note = await getNote(interaction.values[0] ?? '');
      if (!note) {
        await interaction.update({ content: '해당 글을 찾을 수 없습니다.', components: [] });
        return;
      }

      await interaction.update({
        content: '',
        embeds: [noteEmbed(note)],
        components: [],
      });
    }
  }
}
