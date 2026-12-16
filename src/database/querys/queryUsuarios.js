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

const queryBuscarUsuarioPorGoogleId = async (googleId) => {
    return await knex('usuarios')
    .where({ google_id: googleId })
    .first()
}

const queryCriarUsuarioGoogle = async ({ nome, email, google_id }) => {
    const [usuario] = await knex('usuarios')
    .insert({ nome, email, google_id, email_verificado: true })
    .returning(['id', 'nome', 'email', 'tipo', 'email_verificado', 'google_id'])
    return usuario
}

// limparSenha: se a conta ainda não tinha o email verificado, perde a senha ao vincular.
// Evita que alguém que registrou o email de outra pessoa mantenha acesso à conta dela.

const queryVincularGoogle = async (id, googleId, limparSenha) => {
    const dados = { google_id: googleId, email_verificado: true, atualizado_em: knex.fn.now() };
    if (limparSenha) dados.senha_hash = null;
    return await knex('usuarios')
    .where({ id })
    .update(dados)
}

// Redefinir a senha por código prova que a pessoa controla o email,
// então a conta também passa a contar como verificada

const queryAtualizarSenha = async (id, senhaHash) => {
    return await knex('usuarios')
    .where({ id })
    .update({
        senha_hash: senhaHash,
        email_verificado: true,
        versao_token: knex.raw('versao_token + 1'),
        atualizado_em: knex.fn.now(),
    })
}

const queryAtualizarNome = async (id, nome) => {
    const [usuario] = await knex('usuarios')
    .where({ id })
    .update({ nome, atualizado_em: knex.fn.now() })
    .returning(['id', 'nome', 'email', 'tipo', 'email_verificado', 'versao_token'])
    return usuario
}

const queryIncrementarVersaoToken = async (id) => {
    return await knex('usuarios')
    .where({ id })
    .update({ versao_token: knex.raw('versao_token + 1'), atualizado_em: knex.fn.now() })
}

const queryExcluirUsuario = async (id) => {
    return await knex('usuarios')
    .where({id})
    .del()
}

module.exports = {
    queryBuscarUsuarioPorEmail,
    queryBuscarUsuarioPorId,
    queryCriarUsuario,
    queryMarcarEmailVerificado,
    queryCriarUsuarioGoogle,
    queryVincularGoogle,
    queryBuscarUsuarioPorGoogleId,
    queryAtualizarSenha,
    queryAtualizarNome,
    queryExcluirUsuario,
    queryIncrementarVersaoToken
};