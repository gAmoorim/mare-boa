const TEXTOS = {
  verificar_email: { assunto: 'Confirme seu email no Maré Boa', abertura: 'Use o código abaixo para confirmar seu email:' },
  login_google: { assunto: 'Seu código de acesso ao Maré Boa', abertura: 'Use o código abaixo para entrar:' },
  redefinir_senha: { assunto: 'Redefinição de senha do Maré Boa', abertura: 'Use o código abaixo para redefinir sua senha:' },
};

async function enviarEmail({ para, assunto, texto }) {
  const chave = process.env.RESEND_API_KEY;

  if (!chave) {
    if (process.env.NODE_ENV === 'production') throw new Error('RESEND_API_KEY não configurada');
    console.log(`\n[DEV] Email para ${para} | ${assunto}\n${texto}\n`);
    return;
  }

  const resposta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_REMETENTE, to: [para], subject: assunto, text: texto }),
    signal: AbortSignal.timeout(8000),
  });

  if (!resposta.ok) throw new Error(`Falha ao enviar email (HTTP ${resposta.status})`);
}

async function enviarCodigoPorEmail({ para, nome, codigo, finalidade, validadeMinutos }) {
  const { assunto, abertura } = TEXTOS[finalidade];
  const texto = `Olá, ${nome}!\n\n${abertura}\n\n${codigo}\n\nO código vale por ${validadeMinutos} minutos. Se você não pediu, ignore este email.\n\nMaré Boa`;
  await enviarEmail({ para, assunto, texto });
}

module.exports = { enviarEmail, enviarCodigoPorEmail }