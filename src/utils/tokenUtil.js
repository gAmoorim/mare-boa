const jwt = require('jsonwebtoken');

// v = versão do token do usuário. Sair ou trocar a senha aumenta o número no banco e invalida os tokens antigos.
const gerarToken = (usuario) => {
  if (usuario.versao_token === undefined) {
    throw new Error('gerarToken: o usuário precisa trazer o campo versao_token');
  }

  return jwt.sign(
    { id: usuario.id, nome: usuario.nome, tipo: usuario.tipo, v: usuario.versao_token },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRA_EM || '1d' }
  );
};

const dadosPublicos = (usuario) => ({
  id: usuario.id,
  nome: usuario.nome,
  email: usuario.email,
  tipo: usuario.tipo,
  email_verificado: usuario.email_verificado,
});

module.exports = { gerarToken, dadosPublicos };