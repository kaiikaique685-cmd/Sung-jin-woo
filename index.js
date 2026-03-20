const { default: makeWASocket, useMultiFileAuthState, delay, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');
const express = require('express');
const app = express();

// Porta para o Render não derrubar o bot
const port = process.env.PORT || 3000;
app.get('/', (req, res) => res.send('Bot Gojo Online! 🚀'));
app.listen(port, () => console.log(`Servidor rodando na porta ${port}`));

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        version,
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false, // Desativa o QR que buga no Render
        auth: state,
        browser: ["Ubuntu", "Chrome", "20.0.04"]
    });

    // LÓGICA DE CONEXÃO POR CÓDIGO (PAIRING CODE)
    if (!sock.authState.creds.registered) {
        // COLOQUE SEU NÚMERO AQUI COM 55 + DDD + NÚMERO
        // Exemplo: "5511999999999"
        const phoneNumber = "5511939595166"; 
        await delay(5000);
        let code = await sock.requestPairingCode(phoneNumber);
        console.log(`\n\nSEU CÓDIGO DE CONEXÃO: ${code}\n\n`);
    }

    sock.ev.on('creds.update', saveCreds);

    // Mensagem de Boas-vindas
    sock.ev.on('group-participants.update', async (anu) => {
        if (anu.action == 'add') {
            const user = anu.participants[0];
            await sock.sendMessage(anu.id, { 
                text: `Bem-vindo(a) @${user.split('@')[0]}! 🎉\n\nApresente-se com Foto, Nome, Idade e Cidade. Divirta-se!`,
                mentions: [user]
            });
        }
        if (anu.action == 'remove') {
            const user = anu.participants[0];
            await sock.sendMessage(anu.id, { 
                text: `@${user.split('@')[0]} já vai muito tarde hehehe 👋`,
                mentions: [user]
            });
        }
    });

    // Lógica de Comandos (Resumo)
    sock.ev.on('messages.upsert', async m => {
        const msg = m.messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const from = msg.key.remoteJid;
        const body = msg.message.conversation || msg.message.extendedTextMessage?.text || "";

        if (body === '!menu') {
            await sock.sendMessage(from, { text: "🏮 *MENU GOJO*\n\n!perfil\n!trabalhar\n!pcm\n!ban" });
        }
    });
}

startBot();
