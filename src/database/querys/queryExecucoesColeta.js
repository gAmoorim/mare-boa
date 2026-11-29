const knex = require('../connection');

const queryBuscarResumoFontes = async () => {
    const { rows } = await knex.raw(`
      SELECT
        fonte,
        MAX(finalizada_em) FILTER (WHERE status IN ('ok', 'parcial')) AS ultimo_sucesso,
        (SELECT e2.status FROM execucoes_coleta e2
          WHERE e2.fonte = e.fonte
          ORDER BY e2.iniciada_em DESC LIMIT 1) AS ultimo_status
      FROM execucoes_coleta e
      GROUP BY fonte
    `);
    return rows;
}

// A coluna status não tem valor "em andamento", então a execução nasce como
// 'falhou' e só vira 'ok' ao finalizar. Se o processo morrer no meio, fica 'falhou'.
const queryCriarExecucao = async (fonte) => {
    const [linha] = await knex('execucoes_coleta')
    .insert({ fonte, status: 'falhou' })
    .returning('id');
    return typeof linha === 'object' ? linha.id : linha;
}

const queryFinalizarExecucao = async (id, { status, tentativas, erro = null }) => {
    return await knex('execucoes_coleta')
    .where({ id })
    .update({ status, tentativas, erro, finalizada_em: knex.fn.now() })
}

module.exports = { queryBuscarResumoFontes, queryCriarExecucao, queryFinalizarExecucao };