const { atualizarPrevisoes } = require('../services/ingestaoService');

async function controllerAtualizarPrevisoes(req, res) {
  try {
    const fontes = await atualizarPrevisoes();
    const falhas = fontes.filter((f) => f.status === 'falhou').length;
    const todasFalharam = falhas === fontes.length;
    const status = todasFalharam ? 'falhou' : falhas > 0 ? 'parcial' : 'ok';

    // 500 só quando tudo falha, para o GitHub Actions marcar a execução como erro
    return res.status(todasFalharam ? 500 : 200).json({ status, fontes });
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno do servidor' });
  }
}

module.exports = { controllerAtualizarPrevisoes };