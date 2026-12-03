const knex = require('../connection')

const queryInvalidarCodigosAnteriores = async (usuarioId, finalidade) => {
    return await knex('codigos_verificacao')
    .where({ usuario_id: usuarioId, finalidade })
    .whereNull('usado_em')
    .update({ usado_em: knex.fn.now() })
}

const queryCriarCodigo = async (dados) => {
    return await knex('codigos_verificacao').insert(dados)
}

const queryBuscarUltimoCodigoAtivo = async (usuarioId, finalidade) => {
    return await knex('codigos_verificacao') 
    .where({ usuario_id: usuarioId, finalidade })
    .whereNull('usado_em')
    .orderBy('criado_em', 'desc')
    .first()
}

const queryBuscarUltimoCodigoCriado = async (usuarioId, finalidade) => {
    return await knex('codigos_verificacao')
    .where({ usuario_id: usuarioId, finalidade})
    .orderBy('criado_em', 'desc')
    .first()
}

const queryIncrementarTentativas = async (id) => {
    return await knex('codigos_verificacao')
    .where({ id })
    .increment('tentativas', 1)
}

// Devolve quantas linhas mudaram: 0 significa que o código já tinha sido usado
const queryMarcarCodigoUsado = async (id) => {
    return await knex('codigos_verificacao')
    .where({ id })
    .whereNull('usado_em')
    .update({ usado_em: knex.fn.now() })
}

module.exports = {
    queryInvalidarCodigosAnteriores,
    queryCriarCodigo,
    queryBuscarUltimoCodigoAtivo,
    queryBuscarUltimoCodigoCriado,
    queryIncrementarTentativas,
    queryMarcarCodigoUsado,
};
