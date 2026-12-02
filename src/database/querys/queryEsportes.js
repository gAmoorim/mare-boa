const knex = require('../connection');

const queryListarEsportes = async () => {
    return await knex('esportes')
    .select('id', 'slug', 'nome')
    .orderBy('id')
}

const queryListarVinculos = async (praiaIds) => {
    return await knex('praia_esportes as pe')
    .join('esportes as e', 'e.id', 'pe.esporte_id')
    .whereIn('pe.praia_id', praiaIds)
    .select('pe.praia_id', 'e.id as esporte_id', 'e.slug as esporte_slug')
}

const queryBuscarEsportePorSlug = async (slug) => {
    return await knex('esportes')
    .where({ slug })
    .first()
}

const queryBuscarVinculo = async (praiaId, esporteId) => {
    return await knex('praia_esportes')
    .where({ praia_id: praiaId, esporte_id: esporteId })
    .first()
}

const queryListarEsportesDaPraia = async (praiaId) => {
    return await knex('praia_esportes as pe')
    .join('esportes as e', 'e.id', 'pe.esporte_id')
    .where('pe.praia_id', praiaId)
    .select('e.slug', 'e.nome', 'pe.observacoes')
    .orderBy('e.id')
}

module.exports = { queryListarEsportes, queryListarVinculos, queryBuscarEsportePorSlug, queryBuscarVinculo, queryListarEsportesDaPraia };