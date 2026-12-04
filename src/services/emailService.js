const TEXTOS = {
  verificar_email: { assunto: 'Confirme seu email no Maré Boa', abertura: 'Use o código abaixo para confirmar seu email:' },
  login_google: { assunto: 'Seu código de acesso ao Maré Boa', abertura: 'Use o código abaixo para entrar:' },
  redefinir_senha: { assunto: 'Redefinição de senha do Maré Boa', abertura: 'Use o código abaixo para redefinir sua senha:' },
};

async function enviarCodigoPorEmail({ para, nome, codigo, finalidade, validadeMinutos }) {
  const { assunto, abertura } = TEXTOS[finalidade];
  const texto = `Olá, ${nome}!\n\n${abertura}\n\n${codigo}\n\nO código vale por ${validadeMinutos} minutos. Se você não pediu, ignore este email.\n\nMaré Boa`;
  await enviarEmail({ para, assunto, texto });
}

async function enviarComBrevo({ para, assunto, texto }) {
  const resposta = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: process.env.EMAIL_REMETENTE_NOME || 'Maré Boa', email: process.env.EMAIL_REMETENTE_EMAIL },
      to: [{ email: para }],
      subject: assunto,
      textContent: texto,
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!resposta.ok) throw new Error(`Falha ao enviar email pelo Brevo (HTTP ${resposta.status})`);
}

async function enviarComResend({ para, assunto, texto }) {
  const resposta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_REMETENTE, to: [para], subject: assunto, text: texto }),
    signal: AbortSignal.timeout(8000),
  });

  if (!resposta.ok) throw new Error(`Falha ao enviar email pelo Resend (HTTP ${resposta.status})`);
}

async function enviarEmail({ para, assunto, texto }) {
  if (process.env.BREVO_API_KEY) return enviarComBrevo({ para, assunto, texto });
  if (process.env.RESEND_API_KEY) return enviarComResend({ para, assunto, texto });

  if (process.env.NODE_ENV === 'production') throw new Error('Nenhum provedor de email configurado');
  console.log(`\n[DEV] Email para ${para} | ${assunto}\n${texto}\n`);
}

module.exports = { enviarEmail, enviarCodigoPorEmail }