require('dotenv').config();
const knex = require('../database/connection');
const { atualizarPrevisoes } = require('../services/ingestaoService');

(async () => {
  try {
      const resultado = await atualizarPrevisoes();
      console.log(JSON.stringify(resultado, null, 2));
      process.exitCode = resultado.fontes.every((f) => f.status === 'falhou') ? 1 : 0;
    } catch (erro) {
      console.error(erro);
      process.exitCode = 1;
    } finally {
      await knex.destroy();
    }
})();