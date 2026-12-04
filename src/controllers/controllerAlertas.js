const { queryBuscarUsuarioPorId } = require('../database/querys/queryUsuarios');
const {
  queryContarAlertasDoUsuario,
  queryBuscarAlertaDuplicado,
  queryCriarAlerta,
  queryListarAlertasDoUsuario,
  queryBuscarAlertaDoUsuario,
  queryAtualizarAlerta,
  queryExcluirAlerta,
  queryDesativarAlertaPorToken,
} = require('../database/querys/queryAlertas');
const { resolverPraiaEsporte } = require('../services/consultaPraiaService');
const { ErroHttp, responderErro } = require('../utils/erroHttpUtil');

const NIVEIS = ['iniciante', 'intermediario', 'avancado'];
const LIMITE_ALERTAS = 10;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const inteiroEntre = (valor, min, max) => Number.isInteger(valor) && valor >= min && valor <= max;

function validarConfig({ nivel, nota_minima, hora_inicio, hora_fim }) {
  if (!NIVEIS.includes(nivel)) throw new ErroHttp(400, 'Nível inválido');
  if (!inteiroEntre(nota_minima, 0, 100)) throw new ErroHttp(400, 'nota_minima deve ser um inteiro de 0 a 100');
  if (!inteiroEntre(hora_inicio, 0, 23) || !inteiroEntre(hora_fim, 0, 23)) {
    throw new ErroHttp(400, 'As horas devem ser inteiros de 0 a 23');
  }
  if (hora_fim - hora_inicio < 2) {
    throw new ErroHttp(400, 'O intervalo precisa ter pelo menos 2 horas (hora_fim maior que hora_inicio)');
  }
}

function lerIdDaRota(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw new ErroHttp(400, 'Id inválido');
  return id;
}

const formatarAlerta = (a) => ({
  id: a.id,
  praia: { slug: a.praia_slug, nome: a.praia_nome },
  esporte: { slug: a.esporte_slug, nome: a.esporte_nome },
  nivel: a.nivel,
  nota_minima: a.nota_minima,
  hora_inicio: a.hora_inicio,
  hora_fim: a.hora_fim,
  ativo: a.ativo,
  criado_em: a.criado_em,
});

async function controllerCriarAlerta(req, res) {
  try {
    const { praia: praiaSlug, esporte: esporteSlug } = req.body ?? {};
    const config = {
      nivel: req.body?.nivel ?? 'intermediario',
      nota_minima: req.body?.nota_minima ?? 70,
      hora_inicio: req.body?.hora_inicio ?? 5,
      hora_fim: req.body?.hora_fim ?? 18,
    };

    if (!praiaSlug || !esporteSlug) throw new ErroHttp(400, 'Informe praia e esporte');
    validarConfig(config);

    const usuario = await queryBuscarUsuarioPorId(req.usuario.id);
    if (!usuario) throw new ErroHttp(404, 'Usuário não encontrado');
    if (!usuario.email_verificado) throw new ErroHttp(403, 'Verifique seu email para criar alertas');

    const { praia, esporte } = await resolverPraiaEsporte(praiaSlug, esporteSlug, config.nivel);

    if (await queryBuscarAlertaDuplicado(usuario.id, praia.id, esporte.id)) {
      throw new ErroHttp(409, 'Você já tem um alerta para esta praia e esporte');
    }
    if ((await queryContarAlertasDoUsuario(usuario.id)) >= LIMITE_ALERTAS) {
      throw new ErroHttp(400, `Limite de ${LIMITE_ALERTAS} alertas por usuário`);
    }

    let alertaId;
    try {
      alertaId = await queryCriarAlerta({
        usuario_id: usuario.id, praia_id: praia.id, esporte_id: esporte.id, ...config,
      });
    } catch (erro) {
      if (erro.code === '23505') throw new ErroHttp(409, 'Você já tem um alerta para esta praia e esporte');
      throw erro;
    }

    const alerta = await queryBuscarAlertaDoUsuario(alertaId, usuario.id);
    return res.status(201).json(formatarAlerta(alerta));
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerListarAlertas(req, res) {
  try {
    const alertas = await queryListarAlertasDoUsuario(req.usuario.id);
    res.set('Cache-Control', 'no-store');
    return res.status(200).json(alertas.map(formatarAlerta));
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerAtualizarAlerta(req, res) {
  try {
    const id = lerIdDaRota(req);
    const atual = await queryBuscarAlertaDoUsuario(id, req.usuario.id);
    if (!atual) throw new ErroHttp(404, 'Alerta não encontrado');

    const corpo = req.body ?? {};
    const novo = {
      nivel: corpo.nivel ?? atual.nivel,
      nota_minima: corpo.nota_minima ?? atual.nota_minima,
      hora_inicio: corpo.hora_inicio ?? atual.hora_inicio,
      hora_fim: corpo.hora_fim ?? atual.hora_fim,
    };
    validarConfig(novo);

    await queryAtualizarAlerta(id, req.usuario.id, novo);
    const alerta = await queryBuscarAlertaDoUsuario(id, req.usuario.id);
    return res.status(200).json(formatarAlerta(alerta));
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerAlternarAlerta(req, res) {
  try {
    const id = lerIdDaRota(req);
    const ativo = req.body?.ativo;
    if (typeof ativo !== 'boolean') throw new ErroHttp(400, 'ativo deve ser verdadeiro ou falso');

    const atualizados = await queryAtualizarAlerta(id, req.usuario.id, { ativo });
    if (atualizados === 0) throw new ErroHttp(404, 'Alerta não encontrado');

    const alerta = await queryBuscarAlertaDoUsuario(id, req.usuario.id);
    return res.status(200).json(formatarAlerta(alerta));
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerExcluirAlerta(req, res) {
  try {
    const id = lerIdDaRota(req);
    const excluidos = await queryExcluirAlerta(id, req.usuario.id);
    if (excluidos === 0) throw new ErroHttp(404, 'Alerta não encontrado');
    return res.status(204).send();
  } catch (erro) {
    return responderErro(res, erro);
  }
}

// Rota pública, usada pelo link do email. O link só desativa o alerta, e o usuário pode reativar
async function controllerDescadastrarAlerta(req, res) {
  try {
    const { token } = req.params;
    if (!UUID_REGEX.test(token)) throw new ErroHttp(404, 'Link inválido');

    const alterados = await queryDesativarAlertaPorToken(token);
    if (alterados === 0) throw new ErroHttp(404, 'Link inválido');

    return res.status(200).json({ mensagem: 'Alerta desativado. Você não receberá mais este aviso' });
  } catch (erro) {
    return responderErro(res, erro);
  }
}

module.exports = {
  controllerCriarAlerta,
  controllerListarAlertas,
  controllerAtualizarAlerta,
  controllerAlternarAlerta,
  controllerExcluirAlerta,
  controllerDescadastrarAlerta,
};