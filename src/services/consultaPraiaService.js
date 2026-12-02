const { queryBuscarPraiaPorSlug } = require('../database/querys/queryPraias');
const { queryBuscarEsportePorSlug, queryBuscarVinculo } = require('../database/querys/queryEsportes');

const ESPORTES = ['kitesurf', 'surf', 'sup']
const NIVEIS = ['iniciante', 'intermediario', 'avancado']

class ErroConsulta extends Error {
    constructor(status, mensagem) {
        super(mensagem)
        this.status = status
    }
}

async function resolverPraiaEsporte(slug, esporte, nivel = 'intermediario') {
  if (!esporte) throw new ErroConsulta(400, 'Informe o esporte');
  if (!ESPORTES.includes(esporte)) throw new ErroConsulta(400, 'Esporte inválido');
  if (!NIVEIS.includes(nivel)) throw new ErroConsulta(400, 'Nível inválido');

  const praia = await queryBuscarPraiaPorSlug(slug)
  if (!praia) throw new ErroConsulta(404, 'Praia não encontrada')

  const esporteEncontrado = await queryBuscarEsportePorSlug(esporte)
  const vinculo = await queryBuscarVinculo(praia.id, esporteEncontrado.id)
  if (!vinculo) throw new ErroConsulta(400, 'Esporte não disponivel nesta praia')

  return { praia, esporte: esporteEncontrado, nivel}  
}

module.exports = { resolverPraiaEsporte, ErroConsulta };