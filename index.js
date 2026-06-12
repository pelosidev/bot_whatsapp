const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
} = require("@whiskeysockets/baileys");

const pino = require("pino");

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState("auth");
  const qrcode = require("qrcode-terminal");
  const sock = makeWASocket({
    auth: state,
    logger: pino({ level: "debug" }),
  });

  sock.ev.on("connection.update", (update) => {
    console.log(update);
  });

  sock.ev.on("creds.update", saveCreds);

  sock.ev.on("connection.update", ({ connection, qr }) => {
    if (qr) {
      qrcode.generate(qr, { small: true });
    }

    if (connection === "open") {
      console.log("Conectado!");
    }
  });

  sock.ev.on("connection.update", ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log("\nEscaneie o QR Code com o WhatsApp\n");
    }

    if (connection === "close") {
      const shouldReconnect =
        lastDisconnect?.error?.output?.statusCode !==
        DisconnectReason.loggedOut;

      console.log("Conexão encerrada.");

      if (shouldReconnect) {
        startBot();
      }
    }

    if (connection === "open") {
      console.log("Bot conectado!");
    }
  });

  sock.ev.on("group-participants.update", async (event) => {
    try {
      if (event.action !== "add") return;

      const groupId = event.id;

      for (const participant of event.participants) {
        const numero = participant.split("@")[0];

        const mensagem = `🎉 Bem-vind@ @${numero}!

Para a galera se conhecer melhor, deixe sua apresentação seguindo o modelo abaixo:

📸 Fotinho com:
• Nome
• Idade
• Onde mora
• Religião
• Estado civil
• Orientação sexual

📜 Regras do grupo:
• Respeito, educação e boas energias são fundamentais para manter o grupo agradável para todos.
• Invadiu PV sem consentimento = ban.
• Caso se sinta incomodado(a), chame algum ADM no PV.
• Se sentiu ofendido(a), converse no PV da pessoa ou procure um ADM.
• Proibida divulgação de propagandas que não sejam relacionadas a rolês e eventos.
• Ofensas só são toleradas quando claramente estiverem na zoeira entre as partes.

😎🍻✨ Bora interagir, fazer novas amizades e aproveitar o grupo!`;

        await sock.sendMessage(groupId, {
          text: mensagem,
          mentions: [participant],
        });

        console.log(`Boas-vindas enviada para ${numero}`);
      }
    } catch (error) {
      console.error(error);
    }
  });
}

startBot();
