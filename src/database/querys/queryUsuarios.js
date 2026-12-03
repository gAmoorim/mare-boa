const knex = require('../connection')

const queryBuscarUsuarioPorEmail = async (email) => {
    return await knex('usuarios')
    .where({ email})
    .first()
}

const queryBuscarUsuarioPorId = async (id) =>{
    return await knex('usuarios')
    .where({ id })
    .first()
}

const queryCriarUsuario = async ({ nome,email, senha_hash }) => {
    const [usuario] = await knex('usuarios')
    .insert({ nome, email, senha_hash })
    .returning(['id', 'nome', 'email', 'tipo', 'email_verificado'])
    return usuario
}

const queryMarcarEmailVerificado = async (id) => {
    return await knex('usuarios')
    .where({ id })
    .update({ email_verificado: true, atualizado_em: knex.fn.now() })
}

module.exports = {
    queryBuscarUsuarioPorEmail,
    queryBuscarUsuarioPorId,
    queryCriarUsuario,
    queryMarcarEmailVerificado,
};