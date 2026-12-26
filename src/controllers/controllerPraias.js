const { queryListarPraiasComNota, queryBuscarPraiaPorSlug } = require('../database/querys/queryPraias');
const { queryBuscarEsportePorSlug, queryBuscarVinculo, queryListarEsportesDaPraia } = require('../database/querys/queryEsportes');
const { queryBuscarUltimasAtualizacoes, queryListarPrevisoesComNota } = require('../database/querys/queryPrevisoes');
const { classificarDirecao, diferencaAngular, ehNulo } = require('../utils/scoringUtil');
const { queryListarNotasDaPraia, queryListarNotasDasPraias } = require('../database/querys/queryNotas');
const { resumirDia } = require('../services/janelaService');
const { resolverPraiaEsporte, ErroConsulta } = require('../services/consultaPraiaService');
const { inicioDoDiaFortaleza, inicioDoDiaPorData, dataLocalFortaleza, horaLocalFortaleza } = require('../utils/dataUtil');

const ESPORTES = ['kitesurf', 'surf', 'sup'];
const NIVEIS = ['iniciante', 'intermediario', 'avancado'];
const LIMITE_HORAS = 3;
const DIA_MS = 24 * 3600000;
const HORAS_REGUA = Array.from({ length: 13 }, (_, i) => i + 5); // 5h às 17h

function reguaDoDia(notasDoDia) {
  const porHora = new Map(notasDoDia.map((n) => [horaLocalFortaleza(n.data_hora), n]));
  return HORAS_REGUA.map((h) => {
    const n = porHora.get(h);
    if (!n || n.nota === null) return 'sem_dados';
    return n.bloqueada ? 'nao_recomendado' : n.veredito;
  });
}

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
    const hoje = inicioDoDiaFortaleza();
    const amanha = new Date(hoje.getTime() + DIA_MS);
    const horaLocal = horaLocalFortaleza(horaCheia);

    const [linhas, atualizacoes] = await Promise.all([
      queryListarPraiasComNota(esporte, nivel, horaCheia),
      queryBuscarUltimasAtualizacoes(),
    ]);

    const notas = linhas.length
      ? await queryListarNotasDasPraias(
          linhas.map((l) => l.id), linhas[0].esporte_id, nivel, hoje, new Date(hoje.getTime() + 2 * DIA_MS)
        )
      : [];

    const recorte = (r) => ({ janela: r.janela, nota_dia: r.nota_dia, veredito: r.veredito, bloqueada: r.bloqueada });

    const praias = linhas.map((p) => {
    const dela = notas.filter((n) => n.praia_id === p.id);
    const notasHoje = dela.filter((n) => new Date(n.data_hora) < amanha);
    const notasAmanha = dela.filter((n) => new Date(n.data_hora) >= amanha);
    const resumoHoje = resumirDia(notasHoje, { aPartirDe: horaCheia });
    const resumoAmanha = resumirDia(notasAmanha);

      return {
        slug: p.slug,
        nome: p.nome,
        cidade: p.cidade,
        latitude: Number(p.latitude),
        longitude: Number(p.longitude),
        nota: p.nota,
        veredito: p.veredito ?? 'sem_dados',
        bloqueada: p.bloqueada ?? false,
        alertas_seguranca: p.alertas_seguranca ?? [],
        vento_nos: p.vento_nos ?? null,
        direcao_relativa: ehNulo(p.direcao_vento_graus)
          ? null
          : classificarDirecao(diferencaAngular(p.direcao_vento_graus, p.orientacao_costa_graus)),
        hoje: recorte(resumoHoje),
        amanha: recorte(resumoAmanha),
        regua: { hoje: reguaDoDia(notasHoje), amanha: reguaDoDia(notasAmanha) },
      };
    });

    res.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({
      esporte,
      nivel,
      hora_referencia: horaCheia,
      luz: horaLocal >= 5 && horaLocal < 18,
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

function responderErro(res, erro) {
  if (erro instanceof ErroConsulta) return res.status(erro.status).json({ erro: erro.message})
  console.error(erro)
  return res.status(500).json({ erro: 'Erro interno do servidor'})
}

function mensagemSemJanela(resumo, aPartirDe) {
  if (resumo.horas_avaliadas === 0) {
    return aPartirDe ? 'Não há mais horas de luz hoje' : 'Sem dados para este dia';
  }
  if (resumo.veredito === 'sem_dados') return 'Sem dados para este dia';
  if (resumo.bloqueada) return 'Condições bloqueadas por segurança';
  return 'Sem janela boa neste dia';
}

async function controllerMelhorJanela(req, res) {
  try {
    const { praia, esporte, nivel } = await resolverPraiaEsporte(
      req.params.slug, req.query.esporte, req.query.nivel
    );

    const hoje = inicioDoDiaFortaleza();
    let inicio = hoje;

    if (req.query.data !== undefined) {
      inicio = inicioDoDiaPorData(req.query.data);
      if (!inicio) return res.status(400).json({ erro: 'data deve estar no formato AAAA-MM-DD' });
      const diferencaDias = (inicio - hoje) / DIA_MS;
      if (diferencaDias < 0 || diferencaDias > 6) {
        return res.status(400).json({ erro: 'data fora do intervalo da previsão (hoje até 6 dias à frente)' });
      }
    }

    let aPartirDe = null;
    if (inicio.getTime() === hoje.getTime()) {
      aPartirDe = new Date();
      aPartirDe.setUTCMinutes(0, 0, 0);
    }

    const [notas, atualizacoes] = await Promise.all([
      queryListarNotasDaPraia(praia.id, esporte.id, nivel, inicio, new Date(inicio.getTime() + DIA_MS)),
      queryBuscarUltimasAtualizacoes(),
    ]);

    const resumo = resumirDia(notas, { aPartirDe });

    res.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({
      praia: { slug: praia.slug, nome: praia.nome },
      esporte: esporte.slug,
      nivel,
      data: dataLocalFortaleza(inicio),
      janela: resumo.janela,
      nota_dia: resumo.nota_dia,
      veredito: resumo.veredito,
      bloqueada: resumo.bloqueada,
      alertas_seguranca: resumo.alertas_seguranca,
      mensagem: resumo.janela ? null : mensagemSemJanela(resumo, aPartirDe),
      atualizado_em: atualizacoes,
      desatualizado: {
        clima: desatualizado(atualizacoes.clima),
        mar: desatualizado(atualizacoes.mar),
      },
    });
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerPrevisaoSemana(req, res) {
  try {
    const { praia, esporte, nivel } = await resolverPraiaEsporte(
      req.params.slug, req.query.esporte, req.query.nivel
    );

    const inicio = inicioDoDiaFortaleza();
    const fim = new Date(inicio.getTime() + 7 * DIA_MS);

    const [notas, atualizacoes] = await Promise.all([
      queryListarNotasDaPraia(praia.id, esporte.id, nivel, inicio, fim),
      queryBuscarUltimasAtualizacoes(),
    ]);

    const porDia = new Map();
    for (const n of notas) {
      const dia = dataLocalFortaleza(n.data_hora);
      if (!porDia.has(dia)) porDia.set(dia, []);
      porDia.get(dia).push(n);
    }

    const dias = [...porDia.entries()].map(([data, horas]) => {
      const { horas_avaliadas, ...resumo } = resumirDia(horas);
      return { data, ...resumo };
    });

    res.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json({
      praia: { slug: praia.slug, nome: praia.nome },
      esporte: esporte.slug,
      nivel,
      atualizado_em: atualizacoes,
      desatualizado: {
        clima: desatualizado(atualizacoes.clima),
        mar: desatualizado(atualizacoes.mar),
      },
      dias,
    });
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerObterPraia(req, res) {
  try {
    const { slug } = req.params;
    const esporteSlug = req.query.esporte;

    const { praia, esporte, nivel } = esporteSlug
      ? await resolverPraiaEsporte(slug, esporteSlug, req.query.nivel)
      : { praia: await queryBuscarPraiaPorSlug(slug) };

    if (!praia) return res.status(404).json({ erro: 'Praia não encontrada' });

    const [esportes, atualizacoes] = await Promise.all([
      queryListarEsportesDaPraia(praia.id),
      queryBuscarUltimasAtualizacoes(),
    ]);

    const resposta = {
      praia: {
        slug: praia.slug,
        nome: praia.nome,
        cidade: praia.cidade,
        latitude: Number(praia.latitude),
        longitude: Number(praia.longitude),
        orientacao_costa_graus: praia.orientacao_costa_graus,
      },
      esportes,
      atualizado_em: atualizacoes,
      desatualizado: {
        clima: desatualizado(atualizacoes.clima),
        mar: desatualizado(atualizacoes.mar),
      },
    };

     if (esporte) {
      const hoje = inicioDoDiaFortaleza();
      const amanha = new Date(hoje.getTime() + DIA_MS);
      const horaCheia = new Date();
      horaCheia.setUTCMinutes(0, 0, 0);

      const notas = await queryListarNotasDaPraia(
        praia.id, esporte.id, nivel, hoje, new Date(hoje.getTime() + 2 * DIA_MS)
      );
      const notasHoje = notas.filter((n) => new Date(n.data_hora) < amanha);
      const notasAmanha = notas.filter((n) => new Date(n.data_hora) >= amanha);

      const atual = notasHoje.find((n) => new Date(n.data_hora).getTime() === horaCheia.getTime());
      const horaLocal = horaLocalFortaleza(horaCheia);
      const resumoHoje = resumirDia(notasHoje, { aPartirDe: horaCheia });
      const resumoAmanha = resumirDia(notasAmanha);

      resposta.esporte = {
        slug: esporte.slug,
        nivel,
        agora: {
          nota: atual?.nota ?? null,
          veredito: atual?.veredito ?? 'sem_dados',
          bloqueada: atual?.bloqueada ?? false,
          alertas_seguranca: atual?.alertas_seguranca ?? [],
          luz: horaLocal >= 5 && horaLocal < 18,
        },
        hoje: {
          janela: resumoHoje.janela,
          nota_dia: resumoHoje.nota_dia,
          veredito: resumoHoje.veredito,
          mensagem: resumoHoje.janela ? null : mensagemSemJanela(resumoHoje, horaCheia),
        },
        amanha: {
          janela: resumoAmanha.janela,
          nota_dia: resumoAmanha.nota_dia,
          veredito: resumoAmanha.veredito,
          mensagem: resumoAmanha.janela ? null : mensagemSemJanela(resumoAmanha, null),
        },
      };
    }

    res.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    return res.status(200).json(resposta);
  } catch (erro) {
    return responderErro(res, erro);
  }
}

async function controllerCompararPraias(req, res) {
  try {
    const { esporte, nivel } = req.query
    const slugs = [...new Set(
      String(req.query.praias ?? '').split(',').map((s) => s.trim()).filter(Boolean)
    )];

    if (slugs.length < 2 || slugs.length >4) {
      return res.status(400).json({ erro: 'Informe de 2 a 4 praias separadas por vírgula'})
    }

    const hora = req.query.data_hora ? new Date(req.query.data_hora) : new Date();
    if (Number.isNaN(hora.getTime())) {
      return res.status(400).json({ erro: 'data_hora deve estar no formato ISO (ex.: 2026-12-03T15:00:00Z)' });
    }
    hora.setUTCMinutes(0, 0, 0);

    const inicioPrevisao = inicioDoDiaFortaleza();
    if ( hora < inicioPrevisao || hora >= new Date(inicioPrevisao.getTime() + 7 * DIA_MS)) {
      return res.status(400).json({ erro: 'data_hora fora do intervalo da previsão (hoje até 6 dias à frente)' });
    }

    // Se uma praia falhar na validação, a mensagem diz qual foi
    const resolvidas = await Promise.all(slugs.map(async (slug) => {
      try {
        return await resolverPraiaEsporte(slug, esporte, nivel)
      } catch (erro) {
        if (erro instanceof ErroConsulta) throw new ErroConsulta(erro.status, `${slug}: ${erro.message}`);
        throw erro
      }
    }))

    const { esporte: esporteEncontrado, nivel: nivelFinal} = resolvidas[0];
    const fimHora = new Date(hora.getTime() + 3600000)

    const [praias, atualizacoes] = await Promise.all([
      Promise.all(resolvidas.map(async ({ praia }) => {
        const [h] = await queryListarPrevisoesComNota(praia.id, esporteEncontrado.id, nivelFinal, hora, fimHora);
        return {
          slug: praia.slug,
          nome: praia.nome,
          nota: h?.nota ?? null,
          veredito: h?.veredito ?? 'sem_dados',
          bloqueada: h?.bloqueada ?? false,
          alertas_seguranca: h?.alertas_seguranca ?? [],
          vento_nos: h?.vento_nos ?? null,
          rajada_nos: h?.rajada_nos ?? null,
          direcao_relativa: !h || ehNulo(h.direcao_vento_graus)
            ? null
            : classificarDirecao(diferencaAngular(h.direcao_vento_graus, praia.orientacao_costa_graus)),
          onda_altura_m: h?.altura_onda_m ?? null,
          onda_periodo_s: h?.periodo_onda_s ?? null,
          chuva_mm: h?.chuva_mm ?? null,
          probabilidade_chuva: h?.probabilidade_chuva ?? null,
        };
      })),
      queryBuscarUltimasAtualizacoes(),
    ]);

    // Melhor = maior nota entre as não bloqueadas e com dados

    const candidatas = praias.filter((p) => p.nota !== null && !p.bloqueada)
    const melhor = candidatas.length
      ? candidatas.reduce((a, b) => (b.nota > a.nota ? b : a)).slug
      : null;
    
    res.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600')
    return res.status(200).json({
      esporte: esporteEncontrado.slug,
      nivel: nivelFinal,
      data_hora: hora,
      melhor,
      praias,
      atualizado_em: atualizacoes,
      desatualizado: {
        clima: desatualizado(atualizacoes.clima),
        mar: desatualizado(atualizacoes.mar),
      },
    });

  } catch (erro) {
    return responderErro(res, erro)
  }
}

module.exports = 
{ 
  controllerListarPraias, 
  controllerPrevisaoPraia, 
  controllerMelhorJanela, 
  controllerPrevisaoSemana, 
  controllerObterPraia, 
  controllerCompararPraias 
};