const knex = require('../connection');

const queryListarPraiasAtivas = async () => {
    return await knex('praias')
    .where({ ativa: true })
    .select('id', 'slug', 'latitude', 'longitude')
    .orderBy('id')
}

module.exports = { queryListarPraiasAtivas };