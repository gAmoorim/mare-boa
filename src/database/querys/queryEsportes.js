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

const queryListarEsportesPorSlugs = async (slugs) => {
    return await knex('esportes')
    .whereIn('slug', slugs)
    .select('id', 'slug', 'nome')
}

const queryVincularEsporte = async (praiaId, esporteId, observacoes) => {
    return await knex('praia_esportes')
    .insert({ praia_id: praiaId, esporte_id: esporteId, observacoes: observacoes ?? null })
}

// Remove o vínculo e tudo que dependia dele: notas e alertas daquela praia e esporte
const queryDesvincularEsporte = async (praiaId, esporteId) => {
    return await knex.transaction(async (trx) => {
        await trx('praia_esportes').where({ praia_id: praiaId, esporte_id: esporteId }).del()
        await trx('notas').where({ praia_id: praiaId, esporte_id: esporteId }).del()
        const alertasRemovidos = await trx('alertas').where({ praia_id: praiaId, esporte_id: esporteId }).del()
        return { alertas_removidos: alertasRemovidos }
    })
}

module.exports = { 
    queryListarEsportes, queryListarVinculos, 
    queryBuscarEsportePorSlug, queryBuscarVinculo, 
    queryListarEsportesDaPraia, queryListarEsportesPorSlugs,
    queryVincularEsporte, queryDesvincularEsporte
};