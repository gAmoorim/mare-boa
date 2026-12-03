const jwt = require('jsonwebtoken');

const gerarToken = (usuario) =>
  jwt.sign(
    { id: usuario.id, nome: usuario.nome, tipo: usuario.tipo },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRA_EM || '7d' }
  );

const dadosPublicos = (usuario) => ({
  id: usuario.id,
  nome: usuario.nome,
  email: usuario.email,
  tipo: usuario.tipo,
  email_verificado: usuario.email_verificado,
});

module.exports = { gerarToken, dadosPublicos }