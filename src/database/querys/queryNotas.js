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

module.exports = { queryUpsertNotas }