const knex = require('../connection');

// Devolve o id da reserva, ou null se esse alerta já foi enviado para esse dia
const queryReservarEnvio = async (dados) => {
    const [linha] = await knex('envios_alerta')
    .insert(dados)
    .onConflict(['alerta_id', 'data_referencia'])
    .ignore()
    .returning('id')
    if (!linha) return null
    return typeof linha === 'object' ? linha.id : linha
}

const queryDesfazerEnvio = async (id) => {
    return await knex('envios_alerta')
    .where({ id })
    .del()
}

module.exports = { queryReservarEnvio, queryDesfazerEnvio };