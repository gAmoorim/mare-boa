const knex = require('../connection')

const TAMANHO_LOTE = 500;

const queryUpsertNotas = async (linhas) => {
    return await knex.transaction(async (trx) => {
        for (let i = 0; i < linhas.length; i += TAMANHO_LOTE) {
            await trx('notas')
            .insert(linhas.slice(i, i + TAMANHO_LOTE))
            .onConflict(['praia_id', 'esporte_id', 'nivel', 'data_hora'])
            .merge()
        }
    })
}

const queryListarNotasDaPraia = async (praiaId, esporteId, nivel, inicio, fim) => {
    return await knex('notas')
    .where({ praia_id: praiaId, esporte_id: esporteId, nivel })
    .andWhere('data_hora', '>=', inicio)
    .andWhere('data_hora', '<', fim)
    .select('data_hora', 'nota', 'veredito', 'bloqueada', 'alertas_seguranca')
    .orderBy('data_hora')
}

const queryListarNotasDasPraias = async (praiaIds, esporteId, nivel, inicio, fim) => {
    return await knex('notas')
    .whereIn('praia_id', praiaIds)
    .andWhere({ esporte_id: esporteId, nivel })
    .andWhere('data_hora', '>=', inicio)
    .andWhere('data_hora', '<', fim)
    .select('praia_id', 'data_hora', 'nota', 'veredito', 'bloqueada', 'alertas_seguranca')
    .orderBy('data_hora')
}

module.exports = { queryUpsertNotas, queryListarNotasDasPraias, queryListarNotasDaPraia }