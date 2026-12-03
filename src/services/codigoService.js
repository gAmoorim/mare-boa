const crypto = require('crypto');
const { enviarCodigoPorEmail } = require('./emailService');
const { ErroHttp } = require('../utils/erroHttpUtil');
const {
  queryInvalidarCodigosAnteriores,
  queryCriarCodigo,
  queryBuscarUltimoCodigoAtivo,
  queryBuscarUltimoCodigoCriado,
  queryIncrementarTentativas,
  queryMarcarCodigoUsado,
} = require('../database/querys/queryCodigosVerificacao');

const VALIDADE_MINUTOS = 10;
const MAX_TENTATIVAS = 5;
const INTERVALO_REENVIO_MS = 60000;

const gerarCodigo = () => String(crypto.randomInt(0, 1000000)).padStart(6, '0');

// HMAC com segredo: um vazamento do banco não permite descobrir o código por força bruta
const hashCodigo = (usuarioId, finalidade, codigo) =>
  crypto.createHmac('sha256', process.env.JWT_SECRET)
    .update(`${usuarioId}:${finalidade}:${codigo}`)
    .digest('hex');

async function criarEEnviarCodigo(usuario, finalidade) {
  await queryInvalidarCodigosAnteriores(usuario.id, finalidade);

  const codigo = gerarCodigo();
  await queryCriarCodigo({
    usuario_id: usuario.id,
    finalidade,
    codigo_hash: hashCodigo(usuario.id, finalidade, codigo),
    expira_em: new Date(Date.now() + VALIDADE_MINUTOS * 60000),
  });

  await enviarCodigoPorEmail({
    para: usuario.email,
    nome: usuario.nome,
    codigo,
    finalidade,
    validadeMinutos: VALIDADE_MINUTOS,
  });
}

async function podeReenviar(usuarioId, finalidade) {
  const ultimo = await queryBuscarUltimoCodigoCriado(usuarioId, finalidade);
  return !ultimo || Date.now() - new Date(ultimo.criado_em).getTime() >= INTERVALO_REENVIO_MS;
}

async function validarCodigo(usuarioId, finalidade, codigoRecebido) {
  const invalido = () => new ErroHttp(400, 'Código inválido ou expirado');

  const registro = await queryBuscarUltimoCodigoAtivo(usuarioId, finalidade);
  if (!registro || new Date(registro.expira_em) < new Date()) throw invalido();
  if (registro.tentativas >= MAX_TENTATIVAS) {
    throw new ErroHttp(429, 'Muitas tentativas. Solicite um novo código');
  }

  const esperado = Buffer.from(registro.codigo_hash);
  const recebido = Buffer.from(hashCodigo(usuarioId, finalidade, String(codigoRecebido)));
  const confere = esperado.length === recebido.length && crypto.timingSafeEqual(esperado, recebido);

  if (!confere) {
    await queryIncrementarTentativas(registro.id);
    throw invalido();
  }

  const usados = await queryMarcarCodigoUsado(registro.id);
  if (usados === 0) throw invalido();
}

module.exports = { criarEEnviarCodigo, podeReenviar, validarCodigo };