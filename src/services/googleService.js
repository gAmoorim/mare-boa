const { OAuth2Client } = require('google-auth-library')

const cliente = new OAuth2Client();

// Devolve os dados do token, ou null se for inválido (assinatura, audiência ou validade)

async function verificarIdTokenGoogle(idToken) {
    if (!process.env.GOOGLE_CLIENT_ID) throw new Error('GOOGLE_CLIENT_ID não configurado')
    
    try {
        const ticket = await cliente.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID
        });
        return ticket.getPayload()
    } catch {
        return null
    }    
}

module.exports = { verificarIdTokenGoogle }