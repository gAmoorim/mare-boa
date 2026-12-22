const jwt = require('jsonwebtoken');
const { queryBuscarUsuarioPorId } = require('../database/querys/queryUsuarios');
const { NOME_COOKIE } = require('../utils/cookieUtil');

const negar = (res, erro) => res.status(401).json({ erro, sessao_invalida: true });

async function middlewareAutenticar(req, res, next) {
  // Resposta de rota autenticada nunca vai para cache
  res.set('Cache-Control', 'no-store');

  const token = req.cookies?.[NOME_COOKIE];
  if (!token) return res.status(401).json({ erro: 'Você não está logado' });

  let dados;
  try {
    dados = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return negar(res, 'Sessão expirada. Entre novamente');
  }

  try {
    const usuario = await queryBuscarUsuarioPorId(dados.id);
    if (!usuario || (dados.v ?? 0) !== usuario.versao_token) {
      return negar(res, 'Sessão encerrada. Entre novamente');
    }

    req.usuario = { id: usuario.id, nome: usuario.nome, tipo: usuario.tipo };
    return next();
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno do servidor' });
  }
}

module.exports = { middlewareAutenticar };