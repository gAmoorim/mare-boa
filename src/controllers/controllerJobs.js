const { atualizarPrevisoes } = require('../services/ingestaoService');
const { recalcularNotas } = require('../services/calculoNotasService')
const { processarAlertas } = require('../services/alertasService');

async function controllerAtualizarPrevisoes(req, res) {
  try {
    const { fontes, notas, alertas } = await atualizarPrevisoes();
    const falhas = fontes.filter((f) => f.status === 'falhou').length;
    const todasFalharam = falhas === fontes.length;
    const status = todasFalharam ? 'falhou' : falhas > 0 ? 'parcial' : 'ok';

    return res.status(todasFalharam ? 500 : 200).json({ status, fontes, notas, alertas });
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno do servidor' });
  }
}

async function controllerProcessarAlertas(req, res) {
  try {
    const resumo = await processarAlertas();
    return res.status(200).json(resumo);
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno do servidor' });
  }
}

async function controllerRecalcularNotas(req, res) {
  try {
    const { praia_id, esporte_id } = req.body ?? {};

    for (const [nome, valor] of Object.entries({ praia_id, esporte_id })) {
      if (valor !== undefined && !Number.isInteger(valor)) {
        return res.status(400).json({ erro: `${nome} deve ser um número inteiro` });
      }
    }

    const quantidade = await recalcularNotas({ praiaId: praia_id, esporteId: esporte_id });
    return res.status(200).json({ quantidade });
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno do servidor' });
  }
}

module.exports = { controllerProcessarAlertas, controllerAtualizarPrevisoes, controllerRecalcularNotas };