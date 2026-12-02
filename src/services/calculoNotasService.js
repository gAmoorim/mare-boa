const { calcularNotaHora } = require('./notaService')
const { queryListarPraiasParaNota } = require('../database/querys/queryPraias');
const { queryListarVinculos } = require('../database/querys/queryEsportes');
const { queryListarPrevisoesDaPraia } = require('../database/querys/queryPrevisoes');
const { queryUpsertNotas } = require('../database/querys/queryNotas');

const NIVEIS = ['iniciante', 'intermediario', 'avancado'];
const VERSAO_CALCULO = 4; // aumente ao mudar pesos/limites em perfisNotaUtil.js

async function recalcularNotas({ praiaId = null, esporteId = null } = {}) {
  const praias = await queryListarPraiasParaNota(praiaId);
  if (praias.length === 0) return 0;

  const vinculos = await queryListarVinculos(praias.map((p) => p.id));
  let total = 0;

  for (const praia of praias) {
    const previsoes = await queryListarPrevisoesDaPraia(praia.id);
    const esportes = vinculos.filter(
      (v) => v.praia_id === praia.id && (!esporteId || v.esporte_id === esporteId)
    );

    const linhas = [];
    for (const esporte of esportes) {
      for (const nivel of NIVEIS) {
        for (const hora of previsoes) {
          const r = calcularNotaHora({ esporte: esporte.esporte_slug, nivel, praia, hora });
          linhas.push({
            praia_id: praia.id,
            esporte_id: esporte.esporte_id,
            nivel,
            data_hora: hora.data_hora,
            nota: r.nota,
            veredito: r.veredito,
            bloqueada: r.bloqueada,
            alertas_seguranca: r.alertas_seguranca,
            subnotas: JSON.stringify({ ...r.subnotas, nota_bruta: r.nota_bruta }),
            versao_calculo: VERSAO_CALCULO,
          });
        }
      }
    }

    await queryUpsertNotas(linhas);
    total += linhas.length;
  }

  return total;
}

module.exports = { recalcularNotas };