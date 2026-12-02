const { buscarClima, buscarMar } = require('./openMeteoService');
const { queryListarPraiasAtivas } = require('../database/querys/queryPraias');
const { queryUpsertPrevisoes } = require('../database/querys/queryPrevisoes');
const { queryCriarExecucao, queryFinalizarExecucao } = require('../database/querys/queryExecucoesColeta');
const { recalcularNotas } = require('./calculoNotasService');

// Cada fonte é independente: se uma falha, a outra continua e salva normalmente
async function executarFonte(fonte, buscar, praias) {
  const execucaoId = await queryCriarExecucao(fonte);

  try {
    const { linhas, tentativas } = await buscar(praias);
    await queryUpsertPrevisoes(linhas);
    await queryFinalizarExecucao(execucaoId, { status: 'ok', tentativas });
    return { fonte, status: 'ok', tentativas, linhas: linhas.length };
  } catch (erro) {
    await queryFinalizarExecucao(execucaoId, {
      status: 'falhou',
      tentativas: erro.tentativas ?? 1,
      erro: String(erro.message).slice(0, 500),
    });
    return { fonte, status: 'falhou', erro: erro.message };
  }
}

async function atualizarPrevisoes() {
  const praias = await queryListarPraiasAtivas();
  if (praias.length === 0) throw new Error('Nenhuma praia ativa cadastrada');

  const fontes = await Promise.all([
    executarFonte('open-meteo-clima', buscarClima, praias),
    executarFonte('open-meteo-mar', buscarMar, praias),
  ]);

  // Só recalcula se alguma fonte atualizou; falha no cálculo não derruba a coleta
  let notas = { status: 'ignorado' };
  if (fontes.some((f) => f.status === 'ok')) {
    try {
      notas = { status: 'ok', quantidade: await recalcularNotas() };
    } catch (erro) {
      console.error(erro);
      notas = { status: 'falhou', erro: erro.message };
    }
  }

  return { fontes, notas };
}

module.exports = { atualizarPrevisoes };