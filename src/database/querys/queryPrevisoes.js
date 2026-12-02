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

const queryListarPrevisoesDaPraia = async (praiaId) => {
    return await knex('previsoes_horarias')
    .where({ praia_id: praiaId})
    .orderBy('data_hora')
}

const queryBuscarUltimasAtualizacoes = async () => {
    return await knex('previsoes_horarias')
    .max({ clima: 'clima_atualizado_em', mar: 'mar_atualizado_em' })
    .first()
}

const queryListarPrevisoesComNota = async (praiaId, esporteId, nivel, inicio, fim) => {
    return await knex('previsoes_horarias as ph')
    .leftJoin('notas as n', function () {
        this.on('n.praia_id', 'ph.praia_id')
        .andOn('n.data_hora', 'ph.data_hora')
        .andOnVal('n.esporte_id', '=', esporteId)
        .andOnVal('n.nivel', '=', nivel)
    })
    .where('ph.praia_id', praiaId)
    .andWhere('ph.data_hora', '>=', inicio)
    .andWhere('ph.data_hora', '<', fim)
    .select('ph.*', 'n.nota', 'n.veredito', 'n.bloqueada', 'n.alertas_seguranca', 'n.subnotas')
    .orderBy('ph.data_hora')
}

module.exports = { queryUpsertPrevisoes, queryListarPrevisoesDaPraia, queryBuscarUltimasAtualizacoes, queryListarPrevisoesComNota };