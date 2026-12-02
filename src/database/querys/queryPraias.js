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
    .where('p.ativa', true)
    .andWhere('e.slug', esporteSlug)
    .select('p.slug', 'p.nome', 'p.latitude', 'p.longitude',
            'n.nota', 'n.veredito', 'n.bloqueada', 'n.alertas_seguranca')
}

module.exports = { queryListarPraiasAtivas, queryListarPraiasParaNota, queryListarPraiasComNota, queryBuscarPraiaPorSlug };