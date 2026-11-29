const { queryListarEsportes } = require('../database/querys/queryEsportes');

async function controllerListarEsportes(req, res) {
  try {
    const esportes = await queryListarEsportes();
    res.set('Cache-Control', 'public, s-maxage=3600');
    return res.status(200).json(esportes);
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno do servidor' });
  }
}

module.exports = { controllerListarEsportes };