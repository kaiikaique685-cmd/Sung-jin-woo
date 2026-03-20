const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const { Boom } = require('@hapi/boom');
const P = require('pino');

async function connectToWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
    
    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: true,
        logger: P({ level: 'silent' })
    });

    sock.ev.on('creds.update', saveCreds);

    // Evento de Mensagem
    sock.ev.on('messages.upsert', async m => {
        const msg = m.messages[0];
        if (!msg.message || msg.key.fromMe) return;

        const from = msg.key.remoteJid;
        const body = msg.message.conversation || msg.message.extendedTextMessage?.text || "";
        const isGroup = from.endsWith('@g.us');
        const sender = msg.key.participant || from;
        const pushName = msg.pushName || "Usuário";

        // Lógica de Comandos Simples
        if (body.startsWith('!')) {
            const command = body.split(' ')[0].toLowerCase();
            
            switch(command) {
                case '!menu':
                    await sock.sendMessage(from, { text: `Olá ${pushName}!\n\n*MENU GOJO*\n!perfil\n!tapa\n!beijo\n!trabalhar\n!ban (ADM)\n...` });
                    break;
                case '!pcm':
                    await sock.sendMessage(from, { text: "⚠️ *AVISO:* Não invada o PV de membros sem permissão. Sujeito a BAN imediato!" });
                    break;
                // Adicione os outros comandos aqui
            }
        }
    });

    // Evento de Entrada/Saída (Boas-vindas)
    sock.ev.on('group-participants.update', async (anu) => {
        const metadata = await sock.groupMetadata(anu.id);
        for (let jid of anu.participants) {
            if (anu.action == 'add') {
                let txt = `Bem-vindo(a) @${jid.split('@')[0]}! 🎉\n\nLeia as regras e apresente-se com:\n- Foto (Visu Única)\n- Nome\n- Idade\n- Cidade\n\nDivirta-se no ${metadata.subject}!`;
                await sock.sendMessage(anu.id, { text: txt, mentions: [jid] });
            } else if (anu.action == 'remove') {
                await sock.sendMessage(anu.id, { text: `@${jid.split('@')[0]} já vai muito tarde hehehe 👋`, mentions: [jid] });
            }
        }
    });

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect.error instanceof Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
            if (shouldReconnect) connectToWhatsApp();
        } else if (connection === 'open') {
            console.log('Bot Conectado com Sucesso!');
        }
    });
}

connectToWhatsApp();
