const knex = require('../connection');

const TAMANHO_LOTE = 500;

// Serve para clima e mar: o merge() atualiza só as colunas presentes em cada linha,
// então a coleta do clima não apaga os dados do mar (e vice-versa).
// Tudo numa transação: ou salva a fonte inteira, ou nada.
const queryUpsertPrevisoes = async (linhas) => {
    return await knex.transaction(async (trx) => {
        for (let i = 0; i < linhas.length; i += TAMANHO_LOTE) {
            await trx('previsoes_horarias')
            .insert(linhas.slice(i, i + TAMANHO_LOTE))
            .onConflict(['praia_id', 'data_hora'])
            .merge()
        }
    })
}

module.exports = { queryUpsertPrevisoes };