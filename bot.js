
const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  SlashCommandBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');

const { status } = require('minecraft-server-util');
const fs = require('fs');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

const IP = 'lightningSMPserver.aternos.me';
const PORT = 55857;
const CHANNEL_ID = process.env.CHANNEL_ID;

// CARGO AUTORIZADO
const CONFIG_ROLE_ID = '1586021143209574540';

// ARQUIVO DE MENSAGENS
const FILE = './mensagens.json';

function carregarMensagens() {
  try {
    return JSON.parse(fs.readFileSync(FILE, 'utf8'));
  } catch {
    return [];
  }
}

function salvarMensagens(mensagens) {
  fs.writeFileSync(FILE, JSON.stringify(mensagens, null, 2));
}

function autorizado(interaction) {
  return interaction.member?.roles?.cache?.has(CONFIG_ROLE_ID);
}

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
    return { online: false, jogadores: 0 };
  }
}

// COMANDOS
const comandos = [
  new SlashCommandBuilder()
    .setName('ligar')
    .setDescription('Verifica o servidor Lightning SMP'),

  new SlashCommandBuilder()
    .setName('mensagens')
    .setDescription('Criar uma mensagem para anunciar'),

  new SlashCommandBuilder()
    .setName('anunciar')
    .setDescription('Selecionar e enviar uma mensagem salva'),

  new SlashCommandBuilder()
    .setName('excluir_mensagem')
    .setDescription('Excluir uma mensagem salva')
];

client.once('ready', async () => {
  console.log(`Lightning Bot conectado como ${client.user.tag}`);

  for (const comando of comandos) {
    const existente = await client.application.commands.fetch();
    const encontrado = existente.find(c => c.name === comando.name);

    if (encontrado) {
      await encontrado.edit(comando.toJSON());
    } else {
      await client.application.commands.create(comando.toJSON());
    }
  }

  console.log('Comandos registrados!');
  atualizarStatus();
  setInterval(atualizarStatus, 60000);
});

// INTERAÇÕES
client.on('interactionCreate', async interaction => {

  // BOTÕES E MENUS
  if (interaction.isStringSelectMenu()) {

    if (!autorizado(interaction)) {
      return interaction.reply({
        content: '❌ Você não tem permissão para isso.',
        ephemeral: true
      });
    }

    const id = interaction.values[0];
    const mensagens = carregarMensagens();
    const mensagem = mensagens.find(m => m.id === id);

    if (!mensagem) {
      return interaction.reply({
        content: '❌ Mensagem não encontrada.',
        ephemeral: true
      });
    }

    if (interaction.customId === 'selecionar_anuncio') {
      const botao = new ButtonBuilder()
        .setCustomId(`enviar_anuncio:${id}`)
        .setLabel('Enviar mensagem')
        .setEmoji('📢')
        .setStyle(ButtonStyle.Success);

      return interaction.update({
        content: `**Mensagem selecionada:** ${mensagem.nome}`,
        components: [
          new ActionRowBuilder().addComponents(botao)
        ]
      });
    }

    if (interaction.customId === 'selecionar_exclusao') {
      const botao = new ButtonBuilder()
        .setCustomId(`confirmar_exclusao:${id}`)
        .setLabel('Confirmar exclusão')
        .setEmoji('🗑️')
        .setStyle(ButtonStyle.Danger);

      return interaction.update({
        content: `Tem certeza que deseja excluir **${mensagem.nome}**?`,
        components: [
          new ActionRowBuilder().addComponents(botao)
        ]
      });
    }
  }

  if (interaction.isButton()) {

    if (!autorizado(interaction)) {
      return interaction.reply({
        content: '❌ Você não tem permissão para isso.',
        ephemeral: true
      });
    }

    const [acao, id] = interaction.customId.split(':');
    const mensagens = carregarMensagens();
    const indice = mensagens.findIndex(m => m.id === id);

    if (indice === -1) {
      return interaction.reply({
        content: '❌ Mensagem não encontrada.',
        ephemeral: true
      });
    }

    if (acao === 'enviar_anuncio') {
      const mensagem = mensagens[indice];

      const embed = new EmbedBuilder()
        .setColor(0x00BFFF)
        .setTitle(mensagem.titulo)
        .setDescription(mensagem.conteudo)
        .setFooter({ text: 'Lightning SMP ⚡' })
        .setTimestamp();

      await interaction.channel.send({ embeds: [embed] });

      return interaction.update({
        content: '✅ Mensagem enviada com sucesso!',
        components: []
      });
    }

    if (acao === 'confirmar_exclusao') {
      const nome = mensagens[indice].nome;

      mensagens.splice(indice, 1);
      salvarMensagens(mensagens);

      return interaction.update({
        content: `🗑️ **${nome}** foi excluída!`,
        components: []
      });
    }
  }

  // MODAL
  if (interaction.isModalSubmit()) {

    if (interaction.customId === 'criar_mensagem') {
      if (!autorizado(interaction)) {
        return interaction.reply({
          content: '❌ Você não tem permissão.',
          ephemeral: true
        });
      }

      const mensagens = carregarMensagens();

      const novaMensagem = {
        id: require('crypto').randomUUID(),
        nome: interaction.fields.getTextInputValue('nome'),
        titulo: interaction.fields.getTextInputValue('titulo'),
        conteudo: interaction.fields.getTextInputValue('conteudo')
      };

      mensagens.push(novaMensagem);
      salvarMensagens(mensagens);

      return interaction.reply({
        content: `✅ Mensagem **${novaMensagem.nome}** salva com sucesso!`,
        ephemeral: true
      });
    }
  }

  // COMANDOS
  if (!interaction.isChatInputCommand()) return;

  // LIGAR: TODOS PODEM USAR
  if (interaction.commandName === 'ligar') {
    await interaction.deferReply({ ephemeral: true });

    const servidor = await verificarServidor();

    if (servidor.online) {
      return interaction.editReply(
        '🟢 Este servidor já está online!\n\n' +
        'IP: lightningSMPserver.aternos.me\n' +
        'PORTA: 55857'
      );
    }

    return interaction.editReply(
      '🔴 **A Lightning SMP está offline!**\n\n' +
      '**Se você tem permissão do dono:**\n' +
      'Use o link abaixo para ligar o servidor:\n' +
      'https://aternos.org/servers/\n\n' +
      '**CASO NÃO TENHA PERMISSÃO:**\n' +
      'Passe o nome da sua conta Aternos no canal <#1584665968599371888>.\n' +
      'Em algum momento, adicionaremos você à lista de permissões.'
    );
  }

  // PROTEÇÃO DOS OUTROS COMANDOS
  if (!autorizado(interaction)) {
    return interaction.reply({
      content: '🔒 Apenas o cargo **⚙️・Bot Configurer** pode usar esse comando.',
      ephemeral: true
    });
  }

  // CRIAR MENSAGEM
  if (interaction.commandName === 'mensagens') {
    const modal = new ModalBuilder()
      .setCustomId('criar_mensagem')
      .setTitle('Criar mensagem');

    const nome = new TextInputBuilder()
      .setCustomId('nome')
      .setLabel('Nome para identificar a mensagem')
      .setStyle(TextInputStyle.Short)
      .setMaxLength(50)
      .setRequired(true);

    const titulo = new TextInputBuilder()
      .setCustomId('titulo')
      .setLabel('Título do anúncio')
      .setStyle(TextInputStyle.Short)
      .setMaxLength(256)
      .setRequired(true);

    const conteudo = new TextInputBuilder()
      .setCustomId('conteudo')
      .setLabel('Conteúdo da mensagem')
      .setStyle(TextInputStyle.Paragraph)
      .setMaxLength(4000)
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder().addComponents(nome),
      new ActionRowBuilder().addComponents(titulo),
      new ActionRowBuilder().addComponents(conteudo)
    );

    return interaction.showModal(modal);
  }

  // ANUNCIAR
  if (interaction.commandName === 'anunciar') {
    const mensagens = carregarMensagens();

    if (!mensagens.length) {
      return interaction.reply({
        content: '📭 Não existem mensagens salvas.',
        ephemeral: true
      });
    }

    const menu = new StringSelectMenuBuilder()
      .setCustomId('selecionar_anuncio')
      .setPlaceholder('Escolha uma mensagem para enviar')
      .addOptions(
        mensagens.slice(0, 25).map(m => ({
          label: m.nome.slice(0, 100),
          description: m.titulo.slice(0, 100),
          value: m.id
        }))
      );

    return interaction.reply({
      content: '📢 **Mensagens disponíveis:**',
      components: [
        new ActionRowBuilder().addComponents(menu)
      ],
      ephemeral: true
    });
  }

  // EXCLUIR MENSAGEM
  if (interaction.commandName === 'excluir_mensagem') {
    const mensagens = carregarMensagens();

    if (!mensagens.length) {
      return interaction.reply({
        content: '📭 Não existem mensagens para excluir.',
        ephemeral: true
      });
    }

    const menu = new StringSelectMenuBuilder()
      .setCustomId('selecionar_exclusao')
      .setPlaceholder('Escolha uma mensagem para excluir')
      .addOptions(
        mensagens.slice(0, 25).map(m => ({
          label: m.nome.slice(0, 100),
          description: m.titulo.slice(0, 100),
          value: m.id
        }))
      );

    return interaction.reply({
      content: '🗑️ **Qual mensagem deseja excluir?**',
      components: [
        new ActionRowBuilder().addComponents(menu)
      ],
      ephemeral: true
    });
  }
});

// STATUS AUTOMÁTICO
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
