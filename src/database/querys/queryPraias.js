const knex = require('../connection');

const queryListarPraiasAtivas = async () => {
    return await knex('praias')
    .where({ ativa: true })
    .select('id', 'slug', 'latitude', 'longitude')
    .orderBy('id')
}

const queryListarPraiasParaNota = async (praiaId = null) => {
    const consulta = knex('praias')
    .where({ ativa: true})
    .select('id', 'orientacao_costa_graus', 'janela_swell_inicio_graus', 'janela_swell_fim_graus', 'rajada_base_nos')
    .orderBy('id')

    if (praiaId) consulta.where({ id: praiaId });
    return await consulta;

}

const queryBuscarPraiaPorSlug = async (slug) => {
    return await knex('praias')
    .where({ slug, ativa: true })
    .first()
}

const queryListarPraiasComNota = async (esporteSlug, nivel, horaCheia) => {
    return await knex('praias as p')
    .join('praia_esportes as pe', 'pe.praia_id', 'p.id')
    .join('esportes as e', 'e.id', 'pe.esporte_id')
    .leftJoin('notas as n', function () {
        this.on('n.praia_id', 'p.id')
        .andOn('n.esporte_id', 'e.id')
        .andOnVal('n.nivel', '=', nivel)
        .andOnVal('n.data_hora', '=', horaCheia)
    })
    .leftJoin('previsoes_horarias as ph', function () {
        this.on('ph.praia_id', 'p.id')
        .andOnVal('ph.data_hora', '=', horaCheia)
    })
    .where('p.ativa', true)
    .andWhere('e.slug', esporteSlug)
    .select('p.id', 'p.slug', 'p.nome', 'p.cidade', 'p.latitude', 'p.longitude', 'p.orientacao_costa_graus',
            'e.id as esporte_id', 'n.nota', 'n.veredito', 'n.bloqueada', 'n.alertas_seguranca',
            'ph.vento_nos', 'ph.direcao_vento_graus')
}

const queryBuscarPraiaPorId = async (id) => {
    return await knex('praias')
    .where({ id })
    .first()
}

// Inclui praias desativadas: o slug é único em todas
const queryExisteSlug = async (slug) => {
    const linha = await knex('praias')
    .where({ slug })
    .first('id')
    return Boolean(linha)
}

const queryListarTodasPraias = async () => {
    return await knex('praias')
    .orderBy('id')
}

const queryCriarPraiaComEsportes = async (dados, esporteIds) => {
    return await knex.transaction(async (trx) => {
        const [praia] = await trx('praias').insert(dados).returning('*')
        await trx('praia_esportes').insert(
            esporteIds.map((esporte_id) => ({ praia_id: praia.id, esporte_id }))
        )
        return praia
    })
}

const queryAtualizarPraia = async (id, dados) => {
    return await knex('praias')
    .where({ id })
    .update({ ...dados, atualizado_em: knex.fn.now() })
}

module.exports = { 
    queryListarPraiasAtivas,
    queryListarPraiasParaNota, 
    queryListarPraiasComNota, 
    queryBuscarPraiaPorSlug,
    queryBuscarPraiaPorId,
    queryExisteSlug,
    queryListarTodasPraias,
    queryCriarPraiaComEsportes,
    queryAtualizarPraia
};