const jwt = require('jsonwebtoken');

const NOME_COOKIE = 'mare_sessao';

const opcoes = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL),
  sameSite: 'lax',
  path: '/',
});

// O cookie dura o mesmo que o token
function definirCookieSessao(res, token) {
  const { exp } = jwt.decode(token);
  res.cookie(NOME_COOKIE, token, { ...opcoes(), maxAge: exp * 1000 - Date.now() });
}

function limparCookieSessao(res) {
  res.clearCookie(NOME_COOKIE, opcoes());
}

module.exports = { NOME_COOKIE, definirCookieSessao, limparCookieSessao };