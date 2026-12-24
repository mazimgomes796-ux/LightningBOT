
const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const { status } = require('minecraft-server-util');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const IP = 'lightningSMPserver.aternos.me';
const PORT = 55857;
const CHANNEL_ID = process.env.CHANNEL_ID;

async function verificarServidor() {
  try {
    const resposta = await status(IP, PORT, { timeout: 10000 });

    const online =
      resposta.version.protocol !== -1 &&
      !resposta.version.name.includes('Offline');

    return {
      online,
      jogadores: online ? resposta.players.online : 0
    };
  } catch {
    return {
      online: false,
      jogadores: 0
    };
  }
}

client.once('ready', async () => {
  console.log(`Lightning Bot conectado como ${client.user.tag}`);

  const comandos = await client.application.commands.fetch();
  const comando = comandos.find(c => c.name === 'ligar');

  if (!comando) {
    await client.application.commands.create({
      name: 'ligar',
      description: 'Verifica o servidor Lightning SMP'
    });
  }

  atualizarStatus();
  setInterval(atualizarStatus, 60000);
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;
  if (interaction.commandName !== 'ligar') return;

  await interaction.deferReply({ ephemeral: true });

  const servidor = await verificarServidor();

  if (servidor.online) {
    await interaction.editReply(
      'Este servidor já está online. Para entrar use:\n' +
      'IP: lightningSMPserver.aternos.me\n' +
      'PORTA: 55857'
    );
 } else {
    await interaction.editReply(
      '🔴 **A Lightning SMP está offline!**\n\n' +
      '**Se você tem permissão do dono:**\n' +
      'Use o link abaixo para ligar o servidor:\n' +
      'https://aternos.org/servers/\n\n' +
      '**CASO NÃO TENHA PERMISSÃO:**\n' +
      'Passe o nome da sua conta Aternos no canal <#1584665968599371888>.\n' +
      'Em algum momento, adicionaremos você à lista de permissões.'
    );
}
async function atualizarStatus() {
  const canal = await client.channels.fetch(CHANNEL_ID).catch(() => null);
  if (!canal) return;

  const servidor = await verificarServidor();

  const embed = new EmbedBuilder()
    .setColor(servidor.online ? 0x00ff88 : 0xff3333)
    .setTitle('⚡ LIGHTNING SMP')
    .setDescription(
      servidor.online
        ? '🟢 **Servidor ONLINE!**'
        : '🔴 **Servidor OFFLINE**'
    )
    .addFields(
      { name: '👥 Jogadores', value: `${servidor.jogadores}`, inline: true },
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
