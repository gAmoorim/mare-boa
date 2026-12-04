const knex = require('../connection');

const colunasJoin = [
    'a.id', 'a.nivel', 'a.nota_minima', 'a.hora_inicio', 'a.hora_fim', 'a.ativo', 'a.criado_em',
    'p.slug as praia_slug', 'p.nome as praia_nome',
    'e.slug as esporte_slug', 'e.nome as esporte_nome',
];

const queryContarAlertasDoUsuario = async (usuarioId) => {
    const { total } = await knex('alertas')
    .where({ usuario_id: usuarioId })
    .count({ total: '*' })
    .first()
    return Number(total)
}

const queryBuscarAlertaDuplicado = async (usuarioId, praiaId, esporteId) => {
    return await knex('alertas')
    .where({ usuario_id: usuarioId, praia_id: praiaId, esporte_id: esporteId })
    .first()
}

const queryCriarAlerta = async (dados) => {
    const [alerta] = await knex('alertas')
    .insert(dados)
    .returning('id')
    return typeof alerta === 'object' ? alerta.id : alerta
}

const queryListarAlertasDoUsuario = async (usuarioId) => {
    return await knex('alertas as a')
    .join('praias as p', 'p.id', 'a.praia_id')
    .join('esportes as e', 'e.id', 'a.esporte_id')
    .where('a.usuario_id', usuarioId)
    .select(colunasJoin)
    .orderBy('a.id')
}

const queryBuscarAlertaDoUsuario = async (id, usuarioId) => {
    return await knex('alertas as a')
    .join('praias as p', 'p.id', 'a.praia_id')
    .join('esportes as e', 'e.id', 'a.esporte_id')
    .where('a.id', id)
    .andWhere('a.usuario_id', usuarioId)
    .select(colunasJoin)
    .first()
}

const queryAtualizarAlerta = async (id, usuarioId, dados) => {
    return await knex('alertas')
    .where({ id, usuario_id: usuarioId })
    .update({ ...dados, atualizado_em: knex.fn.now() })
}

const queryExcluirAlerta = async (id, usuarioId) => {
    return await knex('alertas')
    .where({ id, usuario_id: usuarioId })
    .del()
}

const queryDesativarAlertaPorToken = async (token) => {
    return await knex('alertas')
    .where({ token_descadastro: token })
    .update({ ativo: false, atualizado_em: knex.fn.now() })
}

const queryListarAlertasAtivosParaEnvio = async () => {
    return await knex('alertas as a')
    .join('usuarios as u', 'u.id', 'a.usuario_id')
    .join('praias as p', 'p.id', 'a.praia_id')
    .join('esportes as e', 'e.id', 'a.esporte_id')
    .where('a.ativo', true)
    .andWhere('u.email_verificado', true)
    .andWhere('p.ativa', true)
    .select(
        'a.id', 'a.praia_id', 'a.esporte_id', 'a.nivel', 'a.nota_minima',
        'a.hora_inicio', 'a.hora_fim', 'a.token_descadastro',
        'u.email', 'u.nome as usuario_nome',
        'p.slug as praia_slug', 'p.nome as praia_nome', 'e.nome as esporte_nome'
    )
}

module.exports = {
    queryContarAlertasDoUsuario,
    queryBuscarAlertaDuplicado,
    queryCriarAlerta,
    queryListarAlertasDoUsuario,
    queryBuscarAlertaDoUsuario,
    queryAtualizarAlerta,
    queryExcluirAlerta,
    queryDesativarAlertaPorToken,
    queryListarAlertasAtivosParaEnvio,
};