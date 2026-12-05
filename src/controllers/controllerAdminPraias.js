const { queryBuscarPraiaPorId, queryExisteSlug, queryListarTodasPraias, queryCriarPraiaComEsportes, queryAtualizarPraia,} = require('../database/querys/queryPraias');
const { queryListarEsportesPorSlugs, queryListarVinculos, queryBuscarVinculo, queryVincularEsporte, queryDesvincularEsporte} = require('../database/querys/queryEsportes');
const { recalcularNotas } = require('../services/calculoNotasService');
const { ErroHttp, responderErro } = require('../utils/erroHttpUtil');

const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const gerarSlug = (texto) => 
    texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
     .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

const ehNumero = (x) => typeof x === 'number' && Number.isFinite(x);
const ehInteiroEntre = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;
const textoValido = (x) => typeof x === 'string' && x.trim().length > 0 && x.trim().length <= 100;

function lerId(valor) {
    const id = Number(valor);
    if (!Number.isInteger(id) || id < 1) throw new ErroHttp(400, 'Id inválido');
    return id;
}

const formatarPraia = (p) => ({
  id: p.id,
  slug: p.slug,
  nome: p.nome,
  cidade: p.cidade,
  latitude: Number(p.latitude),
  longitude: Number(p.longitude),
  orientacao_costa_graus: p.orientacao_costa_graus,
  janela_swell: p.janela_swell_inicio_graus == null
    ? null
    : { inicio: p.janela_swell_inicio_graus, fim: p.janela_swell_fim_graus },
  sensivel_a_mare: p.sensivel_a_mare,
  rajada_base_nos: p.rajada_base_nos,
  ativa: p.ativa,
});

// Valida só os campos enviados (na criação, os obrigatórios precisam vir)
function lerCampos(corpo, { criando }) {
  const dados = {};
  const veio = (campo) => corpo[campo] !== undefined;

  if (criando || veio('nome')) {
    if (!textoValido(corpo.nome)) throw new ErroHttp(400, 'Nome inválido');
    dados.nome = corpo.nome.trim();
  }
  if (criando || veio('cidade')) {
    if (!textoValido(corpo.cidade)) throw new ErroHttp(400, 'Cidade inválida');
    dados.cidade = corpo.cidade.trim();
  }
  if (criando || veio('latitude')) {
    if (!ehNumero(corpo.latitude) || corpo.latitude < -90 || corpo.latitude > 90) {
      throw new ErroHttp(400, 'latitude deve ser um número de -90 a 90');
    }
    dados.latitude = corpo.latitude;
  }
  if (criando || veio('longitude')) {
    if (!ehNumero(corpo.longitude) || corpo.longitude < -180 || corpo.longitude > 180) {
      throw new ErroHttp(400, 'longitude deve ser um número de -180 a 180');
    }
    dados.longitude = corpo.longitude;
  }
  if (criando || veio('orientacao_costa_graus')) {
    if (!ehInteiroEntre(corpo.orientacao_costa_graus, 0, 359)) {
      throw new ErroHttp(400, 'orientacao_costa_graus deve ser um inteiro de 0 a 359');
    }
    dados.orientacao_costa_graus = corpo.orientacao_costa_graus;
  }
  if (veio('janela_swell_inicio_graus') || veio('janela_swell_fim_graus')) {
    const ini = corpo.janela_swell_inicio_graus ?? null;
    const fim = corpo.janela_swell_fim_graus ?? null;
    if ((ini === null) !== (fim === null)) {
      throw new ErroHttp(400, 'Informe início e fim da janela de swell (ou os dois nulos)');
    }
    if (ini !== null && (!ehInteiroEntre(ini, 0, 359) || !ehInteiroEntre(fim, 0, 359))) {
      throw new ErroHttp(400, 'A janela de swell deve ter inteiros de 0 a 359');
    }
    dados.janela_swell_inicio_graus = ini;
    dados.janela_swell_fim_graus = fim;
  }
  if (veio('sensivel_a_mare')) {
    if (typeof corpo.sensivel_a_mare !== 'boolean') throw new ErroHttp(400, 'sensivel_a_mare deve ser verdadeiro ou falso');
    dados.sensivel_a_mare = corpo.sensivel_a_mare;
  }
  if (veio('rajada_base_nos')) {
    if (!ehNumero(corpo.rajada_base_nos) || corpo.rajada_base_nos < 0 || corpo.rajada_base_nos > 30) {
      throw new ErroHttp(400, 'rajada_base_nos deve ser um número de 0 a 30');
    }
    dados.rajada_base_nos = corpo.rajada_base_nos;
  }
  return dados;
}

async function buscarPraiaOu404(id) {
    const praia = await queryBuscarPraiaPorId(id);
    if (!praia) throw new ErroHttp(404, 'Praia não encontrada');
    return praia;
}

async function buscarEsporteOu404(slug) {
    if (typeof slug !== 'string' || !slug) throw new ErroHttp(400, 'Informe o esporte');
  const [esporte] = await queryListarEsportesPorSlugs([slug]);
  if (!esporte) throw new ErroHttp(400, 'Esporte inválido');
  return esporte;
}

async function recalcularSemFalhar(opcoes) {
    try {
        return await recalcularNotas(opcoes)
    } catch (erro) {
        console.error(erro)
        return null;
    }
}

async function controllerAdminListarPraias(req, res) {
  try {
    const praias = await queryListarTodasPraias();
    const vinculos = praias.length ? await queryListarVinculos(praias.map((p) => p.id)) : [];

    res.set('Cache-Control', 'no-store');
    return res.status(200).json(praias.map((p) => ({
      ...formatarPraia(p),
      esportes: vinculos.filter((v) => v.praia_id === p.id).map((v) => v.esporte_slug),
    })));
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerCriarPraia(req, res) {
    try {
        const corpo = req.body ?? {};
        const dados = lerCampos(corpo, { criando: true })

        const slug = corpo.slug !== undefined ? String(corpo.slug) : gerarSlug(dados.nome);
        if (!SLUG_REGEX.test(slug) || slug.length > 80) {
            throw new ErroHttp(400, 'Slug inválido (use letras minúsculas, números e hífens)');
        }
        if (await queryExisteSlug(slug)) throw new ErroHttp(409, 'Já existe uma praia com esse slug');

        if (!Array.isArray(corpo.esportes) || corpo.esportes.length === 0) {
            throw new ErroHttp(400, 'Informe ao menos um esporte');
        }

        const slugsEsportes = [...new Set(corpo.esportes)];
        const esportes = await queryListarEsportesPorSlugs(slugsEsportes)
        if (esportes.length !== slugsEsportes.length) throw new ErroHttp(400, 'Esporte inválido na lista')
        
        let praia;
        try {
            praia = await queryCriarPraiaComEsportes({ slug, ...dados}, esportes.map((e) => e.id));
        } catch (erro) {
            if (erro.code === '23505') throw new ErroHttp(409, 'Já existe uma praia com esse slug');
            throw erro;
        }

        return res.status(201).json({
            ...formatarPraia(praia),
            esportes: esportes.map((e) => e.slug),
            aviso: 'As previsões e as notas desta praia aparecem na próxima coleta'
        });
    } catch (erro) {
        return responderErro(res, erro);
    }
}

async function controllerAtualizarPraia(req, res) {
    try {
        const id = lerId(req.params.id);
        const corpo = req.body ?? {};
        const atual = await buscarPraiaOu404(id);

        if (corpo.slug !== undefined) throw new ErroHttp(400, 'O slug não pode ser alterado')
        
        const dados = lerCampos(corpo, { criando: false })
        if (Object.keys(dados).length === 0) throw new ErroHttp(400, 'Nenhum campo para atualizar');    

        await queryAtualizarPraia(id, dados)
        const praia = await buscarPraiaOu404(id)

        const mudouLocal = ['latitude', 'longitude'].some(
            (c) => dados[c] !== undefined && Number(dados[c]) !== Number(atual[c])
        );
        const mudouNota = ['orientacao_costa_graus', 'janela_swell_inicio_graus', 'janela_swell_fim_graus', 'rajada_base_nos']
            .some((c) => dados[c] !== undefined && dados[c] !== atual[c]);

        // Com coordenadas novas, as previsões salvas são do lugar antigo: a próxima coleta resolve tudo    
        const notasRecalculadas = mudouNota && !mudouLocal
          ? await recalcularSemFalhar({ praiaId: id })
          : null;

        return res.status(200).json({
            ...formatarPraia(praia),
            notas_recalculadas: notasRecalculadas,
            aviso: mudouLocal ? 'Coordenadas alteradas: as previsões e as notas serão atualizadas na próxima coleta' : null,
        });  
    } catch (erro) {
        return responderErro(res, erro);
    }
}

async function controllerDesativarPraia(req, res) {
    try {
        const id = lerId(req.params.id);
        const ativa = req.body?.ativa;
        if (typeof ativa !== 'boolean') throw new ErroHttp(400, 'ativa deve ser verdadeiro ou falso');

        await buscarPraiaOu404(id);
        await queryAtualizarPraia(id, { ativa })

        return res.status(200).json(formatarPraia(await buscarPraiaOu404(id)))
    } catch (erro) {
        return responderErro(res, erro);
    }
}

async function controllerVincularEsporte(req, res) {
  try {
    const id = lerId(req.params.id);
    const { esporte: esporteSlug, observacoes } = req.body ?? {};
    if (observacoes !== undefined && (typeof observacoes !== 'string' || observacoes.length > 500)) {
      throw new ErroHttp(400, 'Observações inválidas (máximo de 500 caracteres)');
    }

    await buscarPraiaOu404(id);
    const esporte = await buscarEsporteOu404(esporteSlug);

    if (await queryBuscarVinculo(id, esporte.id)) {
      throw new ErroHttp(409, 'Esporte já vinculado a esta praia');
    }

    try {
      await queryVincularEsporte(id, esporte.id, observacoes);
    } catch (erro) {
      if (erro.code === '23505') throw new ErroHttp(409, 'Esporte já vinculado a esta praia');
      throw erro;
    }

    const notasCalculadas = await recalcularSemFalhar({ praiaId: id, esporteId: esporte.id });
    return res.status(201).json({ praia_id: id, esporte: esporte.slug, notas_calculadas: notasCalculadas });
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerDesvincularEsporte(req, res) {
  try {
    const id = lerId(req.params.id);
    await buscarPraiaOu404(id);
    const esporte = await buscarEsporteOu404(req.params.esporte);

    if (!(await queryBuscarVinculo(id, esporte.id))) throw new ErroHttp(404, 'Vínculo não encontrado');

    const { alertas_removidos } = await queryDesvincularEsporte(id, esporte.id);
    return res.status(200).json({ mensagem: 'Esporte desvinculado', alertas_removidos });
  } catch (erro) {
    return responderErro(res, erro);
  }
}

module.exports = {
  controllerAdminListarPraias,
  controllerCriarPraia,
  controllerAtualizarPraia,
  controllerDesativarPraia,
  controllerVincularEsporte,
  controllerDesvincularEsporte,
};