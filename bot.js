const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const { status } = require('minecraft-server-util');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const IP = 'dragonet.aternos.host';
const PORT = 55857;
const CHANNEL_ID = process.env.CHANNEL_ID;

client.once('ready', () => {
  console.log(`Lightning Bot conectado como ${client.user.tag}`);
  atualizarStatus();
  setInterval(atualizarStatus, 60000);
});

async function atualizarStatus() {
  const canal = await client.channels.fetch(CHANNEL_ID).catch(() => null);
  if (!canal) return;

  let online = false;
  let jogadores = 0;

  try {
    const resposta = await status(IP, PORT, { timeout: 10000 });
    online = true;
    jogadores = resposta.players.online;
    console.log('Servidor detectado!', jogadores, 'jogadores');
  } catch (erro) {
    console.log('Falha na consulta Java:', erro.message);
  }

  const embed = new EmbedBuilder()
    .setColor(online ? 0x00ff88 : 0xff3333)
    .setTitle('⚡ LIGHTNING SMP')
    .setDescription(online ? '🟢 **Servidor ONLINE!**' : '🔴 **Servidor OFFLINE**')
    .addFields(
      { name: '👥 Jogadores', value: `${jogadores}`, inline: true },
      { name: '☕ Java', value: 'LightningSMPserver.aternos.me:55857', inline: true },
      { name: '📱 Bedrock', value: 'LightningSMPserver.aternos.me\nPorta: 55857', inline: true }
    )
    .setFooter({ text: 'Lightning SMP • Status automático' })
    .setTimestamp();

  const mensagens = await canal.messages.fetch({ limit: 10 }).catch(() => null);
  const mensagem = mensagens?.find(m =>
    m.author.id === client.user.id &&
    m.embeds[0]?.title === '⚡ LIGHTNING SMP'
  );

  if (mensagem) {
    await mensagem.edit({ embeds: [embed] });
  } else {
    await canal.send({ embeds: [embed] });
  }
}

client.login(process.env.DISCORD_TOKEN);
