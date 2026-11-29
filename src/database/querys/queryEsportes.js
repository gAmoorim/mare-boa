const knex = require('../connection');

const queryListarEsportes = async () => {
    return await knex('esportes')
    .select('id', 'slug', 'nome')
    .orderBy('id')
}

module.exports = { queryListarEsportes };