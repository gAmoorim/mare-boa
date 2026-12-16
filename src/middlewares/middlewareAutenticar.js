const jwt = require('jsonwebtoken');
const { queryBuscarUsuarioPorId } = require('../database/querys/queryUsuarios');

const negar = (res, erro) => res.status(401).json({ erro, sessao_invalida: true });

async function middlewareAutenticar(req, res, next) {
  const [tipo, token] = (req.get('authorization') ?? '').split(' ');
  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Token não informado' });
  }

  let dados;
  try {
    dados = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return negar(res, 'Token inválido ou expirado');
  }

  try {
    const usuario = await queryBuscarUsuarioPorId(dados.id);
    // Tokens antigos, sem "v", valem como versão 0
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