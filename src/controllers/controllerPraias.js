const { queryListarPraiasComNota, queryBuscarPraiaPorSlug } = require('../database/querys/queryPraias');
const { queryBuscarEsportePorSlug, queryBuscarVinculo } = require('../database/querys/queryEsportes');
const { queryBuscarUltimasAtualizacoes, queryListarPrevisoesComNota } = require('../database/querys/queryPrevisoes');
const { classificarDirecao, diferencaAngular, ehNulo } = require('../utils/scoringUtil');
const { inicioDoDiaFortaleza } = require('../utils/dataUtil');

const ESPORTES = ['kitesurf', 'surf', 'sup'];
const NIVEIS = ['iniciante', 'intermediario', 'avancado'];
const LIMITE_HORAS = 3;

const desatualizado = (data) =>
  !data || (Date.now() - new Date(data).getTime()) / 3600000 > LIMITE_HORAS;

// Sem dados vai para o fim, depois as bloqueadas, e as demais por nota
const pontosDeOrdem = (p) => (p.nota === null ? -2 : p.bloqueada ? -1 : p.nota);

async function controllerListarPraias(req, res) {
  try {
    const { esporte, nivel = 'intermediario' } = req.query;

    if (!esporte) return res.status(400).json({ erro: 'Informe o esporte' });
    if (!ESPORTES.includes(esporte)) return res.status(400).json({ erro: 'Esporte inválido' });
    if (!NIVEIS.includes(nivel)) return res.status(400).json({ erro: 'Nível inválido' });

    const horaCheia = new Date();
    horaCheia.setUTCMinutes(0, 0, 0);

    const [linhas, atualizacoes] = await Promise.all([
      queryListarPraiasComNota(esporte, nivel, horaCheia),
      queryBuscarUltimasAtualizacoes(),
    ]);

    const praias = linhas
      .map((p) => ({
        slug: p.slug,
        nome: p.nome,
        latitude: Number(p.latitude),
        longitude: Number(p.longitude),
        nota: p.nota,
        veredito: p.veredito ?? 'sem_dados',
        bloqueada: p.bloqueada ?? false,
        alertas_seguranca: p.alertas_seguranca ?? [],
      }))
      .sort((a, b) => pontosDeOrdem(b) - pontosDeOrdem(a));

    res.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({
      esporte,
      nivel,
      hora_referencia: horaCheia,
      atualizado_em: atualizacoes,
      desatualizado: {
        clima: desatualizado(atualizacoes.clima),
        mar: desatualizado(atualizacoes.mar),
      },
      praias,
    });
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno do servidor' });
  }
}

async function controllerPrevisaoPraia(req, res) {
  try {
    const { slug } = req.params;
    const { esporte, nivel = 'intermediario' } = req.query;
    const dias = req.query.dias === undefined ? 7 : Number(req.query.dias);

    if (!esporte) return res.status(400).json({ erro: 'Informe o esporte' });
    if (!ESPORTES.includes(esporte)) return res.status(400).json({ erro: 'Esporte inválido' });
    if (!NIVEIS.includes(nivel)) return res.status(400).json({ erro: 'Nível inválido' });
    if (!Number.isInteger(dias) || dias < 1 || dias > 7) {
      return res.status(400).json({ erro: 'dias deve ser um número de 1 a 7' });
    }

    const praia = await queryBuscarPraiaPorSlug(slug);
    if (!praia) return res.status(404).json({ erro: 'Praia não encontrada' });

    const esporteEncontrado = await queryBuscarEsportePorSlug(esporte);
    const vinculo = await queryBuscarVinculo(praia.id, esporteEncontrado.id);
    if (!vinculo) return res.status(400).json({ erro: 'Esporte não disponível nesta praia' });

    const inicio = inicioDoDiaFortaleza();
    const fim = new Date(inicio.getTime() + dias * 24 * 3600000);

    const [linhas, atualizacoes] = await Promise.all([
      queryListarPrevisoesComNota(praia.id, esporteEncontrado.id, nivel, inicio, fim),
      queryBuscarUltimasAtualizacoes(),
    ]);

    const horas = linhas.map((h) => ({
      data_hora: h.data_hora,
      vento_nos: h.vento_nos,
      rajada_nos: h.rajada_nos,
      direcao_vento_graus: h.direcao_vento_graus,
      direcao_relativa: ehNulo(h.direcao_vento_graus)
        ? null
        : classificarDirecao(diferencaAngular(h.direcao_vento_graus, praia.orientacao_costa_graus)),
      temperatura_c: h.temperatura_c,
      chuva_mm: h.chuva_mm,
      probabilidade_chuva: h.probabilidade_chuva,
      indice_uv: h.indice_uv,
      onda: { altura_m: h.altura_onda_m, periodo_s: h.periodo_onda_s, direcao_graus: h.direcao_onda_graus },
      swell: { altura_m: h.altura_swell_m, periodo_s: h.periodo_swell_s, direcao_graus: h.direcao_swell_graus },
      nivel_mar_m: h.nivel_mar_m,
      nota: h.nota ?? null,
      veredito: h.veredito ?? 'sem_dados',
      bloqueada: h.bloqueada ?? false,
      alertas_seguranca: h.alertas_seguranca ?? [],
      subnotas: h.subnotas ?? null,
    }));

    res.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({
      praia: {
        slug: praia.slug,
        nome: praia.nome,
        latitude: Number(praia.latitude),
        longitude: Number(praia.longitude),
        orientacao_costa_graus: praia.orientacao_costa_graus,
      },
      esporte,
      nivel,
      mare_estimada: true,
      atualizado_em: atualizacoes,
      desatualizado: {
        clima: desatualizado(atualizacoes.clima),
        mar: desatualizado(atualizacoes.mar),
      },
      horas,
    });
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno do servidor' });
  }
}

module.exports = { controllerListarPraias, controllerPrevisaoPraia };