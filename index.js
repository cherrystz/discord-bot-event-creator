import { 
  Client, 
  GatewayIntentBits, 
  REST, 
  Routes, 
  SlashCommandBuilder, 
  EmbedBuilder, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle 
} from 'discord.js';
import dotenv from 'dotenv';

dotenv.config();

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

if (!TOKEN || TOKEN === 'your_bot_token_here') {
  console.error('❌ กรุณาตั้งค่า DISCORD_TOKEN ในไฟล์ .env ก่อนเริ่มใช้งาน!');
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

// สร้าง Slash Command /event
const eventCommand = new SlashCommandBuilder()
  .setName('event')
  .setDescription('สร้างรายการเช็กชื่อผู้เข้าร่วม')
  .addStringOption(option => 
    option.setName('title')
      .setDescription('หัวข้อกิจกรรม')
      .setRequired(true)
  );

client.once('clientReady', async (c) => {
  console.log(`🤖 บอทออนไลน์แล้วในชื่อ: ${c.user.tag}`);
  const rest = new REST({ version: '10' }).setToken(TOKEN);
  try {
    if (GUILD_ID && GUILD_ID.trim() !== '') {
      await rest.put(
        Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
        { body: [eventCommand.toJSON()] }
      );
      console.log(`✅ ลงทะเบียน Slash Command /event บน Guild ID: ${GUILD_ID} เรียบร้อย!`);
    } else {
      await rest.put(
        Routes.applicationCommands(CLIENT_ID),
        { body: [eventCommand.toJSON()] }
      );
      console.log('✅ ลงทะเบียน Slash Command /event แบบ Global เรียบร้อย!');
    }
  } catch (error) {
    console.error('❌ เกิดข้อผิดพลาดในการลงทะเบียน Slash Command:', error);
  }
});

// บันทึกสถานะกิจกรรมในหน่วยความจำ (messageId -> { title, readySet: Set<userId>, maybeSet: Set<userId> })
const eventStore = new Map();

// ดึง Tag ผู้ใช้ออกจาก Embed เดิม หากบอทถูกรีสตาร์ต
function parseEmbedContent(embed) {
  let readyList = [];
  let maybeList = [];
  
  for (const field of embed.fields || []) {
    if (field.name.includes('พร้อมเข้าร่วม')) {
      if (field.value && field.value !== '-') {
        // ดึงเฉพาะ User ID จากรูปแบบ <@123456789>
        const matches = field.value.match(/<@!?(\d+)>/g);
        if (matches) {
          readyList = matches.map(m => m.replace(/<@!?(\d+)>/, '$1'));
        }
      }
    } else if (field.name.includes('ยังไม่แน่ใจ')) {
      if (field.value && field.value !== '-') {
        const matches = field.value.match(/<@!?(\d+)>/g);
        if (matches) {
          maybeList = matches.map(m => m.replace(/<@!?(\d+)>/, '$1'));
        }
      }
    }
  }
  return { readyList, maybeList };
}

// สร้างรูปแบบข้อความ Embed และปุ่มกด 2 ชอยส์
function buildEventMessage(title, readySet, maybeSet) {
  const readyArray = Array.from(readySet);
  const maybeArray = Array.from(maybeSet);

  const readyText = readyArray.length > 0
    ? readyArray.map((id, i) => `${i + 1}. <@${id}>`).join('\n')
    : '-';

  const maybeText = maybeArray.length > 0
    ? maybeArray.map((id, i) => `${i + 1}. <@${id}>`).join('\n')
    : '-';

  const embed = new EmbedBuilder()
    .setTitle(title)
    .setColor(0x3498db)
    .addFields(
      { name: `[พร้อมเข้าร่วม] (${readyArray.length})`, value: readyText, inline: false },
      { name: `[ยังไม่แน่ใจ] (${maybeArray.length})`, value: maybeText, inline: false }
    );

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('status_ready')
      .setLabel('พร้อมเข้าร่วม')
      .setEmoji('✅')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId('status_maybe')
      .setLabel('ยังไม่แน่ใจ')
      .setEmoji('❓')
      .setStyle(ButtonStyle.Secondary)
  );

  return { embeds: [embed], components: [row] };
}

client.on('interactionCreate', async (interaction) => {
  // 1. Slash Command /event
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName === 'event') {
      const title = interaction.options.getString('title');
      const readySet = new Set();
      const maybeSet = new Set();

      const msgData = buildEventMessage(title, readySet, maybeSet);
      const reply = await interaction.reply({ ...msgData, withResponse: true });

      eventStore.set(reply.id, {
        title,
        readySet,
        maybeSet
      });
    }
    return;
  }

  // 2. Button Interaction
  if (interaction.isButton()) {
    const messageId = interaction.message.id;
    let eventData = eventStore.get(messageId);

    // ดึงข้อมูลเดิมจาก Embed หากบอทเคยรีสตาร์ต
    if (!eventData) {
      const embed = interaction.message.embeds[0];
      const title = embed?.title || 'กิจกรรม';
      const parsed = parseEmbedContent(embed);

      const readySet = new Set(parsed.readyList);
      const maybeSet = new Set(parsed.maybeList);

      eventData = { title, readySet, maybeSet };
      eventStore.set(messageId, eventData);
    }

    const userId = interaction.user.id;

    if (interaction.customId === 'status_ready') {
      const isAlreadyReady = eventData.readySet.has(userId);

      eventData.readySet.delete(userId);
      eventData.maybeSet.delete(userId);

      // ถ้ายังไม่เคยอยู่ ให้เพิ่มเข้า [พร้อมเข้าร่วม] (ถ้าเคยอยู่แล้วจะเป็นการกดซ้ำเพื่อยกเลิก)
      if (!isAlreadyReady) {
        eventData.readySet.add(userId);
      }

      const updated = buildEventMessage(eventData.title, eventData.readySet, eventData.maybeSet);
      await interaction.update(updated);
    } 
    else if (interaction.customId === 'status_maybe') {
      const isAlreadyMaybe = eventData.maybeSet.has(userId);

      eventData.readySet.delete(userId);
      eventData.maybeSet.delete(userId);

      // ถ้ายังไม่เคยอยู่ ให้เพิ่มเข้า [ยังไม่แน่ใจ] (ถ้าเคยอยู่แล้วจะเป็นการกดซ้ำเพื่อยกเลิก)
      if (!isAlreadyMaybe) {
        eventData.maybeSet.add(userId);
      }

      const updated = buildEventMessage(eventData.title, eventData.readySet, eventData.maybeSet);
      await interaction.update(updated);
    }
  }
});

client.login(TOKEN);
