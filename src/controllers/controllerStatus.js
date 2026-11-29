const { queryBuscarResumoFontes } = require('../database/querys/queryExecucoesColeta');

const FONTES = ['open-meteo-clima', 'open-meteo-mar'];
const LIMITE_HORAS = 3;

async function controllerStatusSistema(req, res) {
  try {
    const rows = await queryBuscarResumoFontes();

    const agora = Date.now();
    const fontes = FONTES.map((fonte) => {
      const linha = rows.find((r) => r.fonte === fonte);
      const ultimoSucesso = linha?.ultimo_sucesso ?? null;
      const idadeHoras = ultimoSucesso
        ? Math.round(((agora - new Date(ultimoSucesso).getTime()) / 3600000) * 10) / 10
        : null;

      return {
        fonte,
        ultimo_status: linha?.ultimo_status ?? null,
        ultimo_sucesso: ultimoSucesso,
        idade_horas: idadeHoras,
        desatualizada: idadeHoras === null || idadeHoras > LIMITE_HORAS,
      };
    });

    res.set('Cache-Control', 'no-store');
    return res.status(200).json({ saudavel: fontes.every((f) => !f.desatualizada), fontes });
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno do servidor' });
  }
}

module.exports = { controllerStatusSistema };