const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const IP = 'LightningSMPserver.aternos.me';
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
    const resposta = await fetch(
      `https://api.mcstatus.io/v2/status/java/${IP}:${PORT}`
    );

    if (!resposta.ok) throw new Error('Falha na consulta');

    const dados = await resposta.json();
console.log('Resposta MCStatus:', JSON.stringify(dados));
online = dados.online === true;
jogadores = dados.players?.online ?? 0;
  } catch (erro) {
    console.log('Erro ao consultar servidor:', erro.message);
  }

  const embed = new EmbedBuilder()
    .setColor(online ? 0x00ff88 : 0xff3333)
    .setTitle('⚡ LIGHTNING SMP')
    .setDescription(online ? '🟢 **Servidor ONLINE!**' : '🔴 **Servidor OFFLINE**')
    .addFields(
      { name: '👥 Jogadores', value: `${jogadores}`, inline: true },
      { name: '☕ Java', value: `${IP}:${PORT}`, inline: true },
      { name: '📱 Bedrock', value: `${IP}\nPorta: ${PORT}`, inline: true }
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
