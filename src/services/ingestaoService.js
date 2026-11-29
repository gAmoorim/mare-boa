const { buscarClima, buscarMar } = require('./openMeteoService');
const { queryListarPraiasAtivas } = require('../database/querys/queryPraias');
const { queryUpsertPrevisoes } = require('../database/querys/queryPrevisoes');
const { queryCriarExecucao, queryFinalizarExecucao } = require('../database/querys/queryExecucoesColeta');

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

  return await Promise.all([
    executarFonte('open-meteo-clima', buscarClima, praias),
    executarFonte('open-meteo-mar', buscarMar, praias),
  ]);
}

module.exports = { atualizarPrevisoes };