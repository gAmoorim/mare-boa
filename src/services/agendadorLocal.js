const { atualizarPrevisoes } = require('./ingestaoService');
const { queryBuscarUltimasAtualizacoes } = require('../database/querys/queryPrevisoes')

const UMA_HORA = 60 * 60 * 1000;
let rodando = false;

async function rodar(motivo) {
    if (rodando) return;
    rodando = true;
    try {
        const r = await atualizarPrevisoes();
        console.log(`[agendador] ${motivo}: ${r.fontes.map((f) => `${f.fonte} = ${f.status}`).join(', ')}`);
    } catch (erro) {
        console.error('[agendador] falhou:', erro.message)
    } finally {
        rodando = false;
    }
}

function iniciarAgendadorLocal() {
  // Ao ligar, atualiza se o último dado tem mais de 1 hora
  queryBuscarUltimasAtualizacoes()
    .then(({ clima, mar }) => {
      const maisAntigo = Math.min(...[clima, mar].map((d) => (d ? new Date(d).getTime() : 0)));
      if (Date.now() - maisAntigo > UMA_HORA) rodar('ao iniciar');
    })
    .catch((erro) => console.error('[agendador]', erro.message));

  const timer = setInterval(() => rodar('a cada hora'), UMA_HORA);
  timer.unref();
  console.log('[agendador] as previsões serão atualizadas a cada hora enquanto o servidor estiver ligado');
}

module.exports = { iniciarAgendadorLocal }