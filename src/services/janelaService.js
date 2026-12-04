const { classificarVeredito } = require('./notaService');
const { horaLocalFortaleza } = require('../utils/dataUtil');

const HORA_INICIO_LUZ = 5;
const HORA_FIM_LUZ = 18; // a última hora avaliada é a de 17h às 18h
const NOTA_MINIMA_JANELA = 50;
const TAMANHO_MIN = 2;
const TAMANHO_MAX = 4;
const TAMANHO_MAX_ESTENDIDA = 6;
const TOLERANCIA_EXTENSAO = 10;
const NOTA_MAX_SEM_JANELA = 44;
const HORA_MS = 3600000;

const media = (horas) => horas.reduce((soma, h) => soma + h.nota, 0) / horas.length;
const elegivel = (h) => h.nota !== null && !h.bloqueada && h.nota >= NOTA_MINIMA_JANELA;

function filtrarHorasDeLuz(horas, horaInicio = HORA_INICIO_LUZ, horaFim = HORA_FIM_LUZ) {
  return horas.filter((h) => {
    const hora = horaLocalFortaleza(h.data_hora);
    return hora >= horaInicio && hora < horaFim;
  });
}

// Quebra em sequências de horas elegíveis e consecutivas (horas em ordem crescente)
function sequenciasElegiveis(horas) {
  const sequencias = [];
  let atual = [];

  for (const h of horas) {
    if (!elegivel(h)) {
      if (atual.length) sequencias.push(atual);
      atual = [];
      continue;
    }
    const anterior = atual[atual.length - 1];
    const consecutiva = anterior && new Date(h.data_hora) - new Date(anterior.data_hora) === HORA_MS;
    if (anterior && !consecutiva) {
      sequencias.push(atual);
      atual = [];
    }
    atual.push(h);
  }
  if (atual.length) sequencias.push(atual);
  return sequencias;
}

function melhorJanela(horas) {
  let melhor = null;

  for (const seq of sequenciasElegiveis(horas)) {
    for (let tam = TAMANHO_MIN; tam <= Math.min(TAMANHO_MAX, seq.length); tam++) {
      for (let i = 0; i + tam <= seq.length; i++) {
        const m = media(seq.slice(i, i + tam));
        const melhora = !melhor || m > melhor.media + 1e-9
          || (Math.abs(m - melhor.media) < 1e-9 && tam > melhor.tam);
        if (melhora) melhor = { seq, inicio: i, fim: i + tam, tam, media: m };
      }
    }
  }
  if (!melhor) return null;

  // Estende para os dois lados enquanto a hora vizinha ficar perto da média
  const { seq } = melhor;
  let { inicio, fim } = melhor;
  const limite = melhor.media - TOLERANCIA_EXTENSAO;

  while (fim - inicio < TAMANHO_MAX_ESTENDIDA) {
    const antes = seq[inicio - 1];
    const depois = seq[fim];
    const okAntes = antes && antes.nota >= limite;
    const okDepois = depois && depois.nota >= limite;
    if (!okAntes && !okDepois) break;
    if (okDepois && (!okAntes || depois.nota >= antes.nota)) fim++;
    else inicio--;
  }

  const horasJanela = seq.slice(inicio, fim);
  const notaMedia = Math.round(media(horasJanela));

  return {
    inicio: new Date(horasJanela[0].data_hora),
    fim: new Date(new Date(horasJanela[horasJanela.length - 1].data_hora).getTime() + HORA_MS),
    nota_media: notaMedia,
    veredito: classificarVeredito(notaMedia),
    horas: horasJanela.length,
  };
}

// horas: notas de UM dia, em ordem. aPartirDe: ignora horas anteriores (usado para "hoje")
function resumirDia(horas, { aPartirDe = null, horaInicio = HORA_INICIO_LUZ, horaFim = HORA_FIM_LUZ } = {}) {
  const consideradas = filtrarHorasDeLuz(horas, horaInicio, horaFim)
    .filter((h) => !aPartirDe || new Date(h.data_hora) >= aPartirDe);

  const base = {
    janela: null, nota_dia: null, veredito: 'sem_dados', bloqueada: false,
    alertas_seguranca: [], horas_avaliadas: consideradas.length,
  };

  const comNota = consideradas.filter((h) => h.nota !== null);
  if (comNota.length === 0) return base;

  const alertas = [...new Set(
    consideradas.filter((h) => h.bloqueada).flatMap((h) => h.alertas_seguranca ?? [])
  )];

  const janela = melhorJanela(consideradas);
  if (janela) {
    return { ...base, janela, nota_dia: janela.nota_media, veredito: janela.veredito, alertas_seguranca: alertas };
  }

  const livres = comNota.filter((h) => !h.bloqueada);
  if (livres.length === 0) {
    return { ...base, nota_dia: 0, veredito: 'nao_recomendado', bloqueada: true, alertas_seguranca: alertas };
  }

  const nota = Math.min(Math.max(...livres.map((h) => h.nota)), NOTA_MAX_SEM_JANELA);
  return { ...base, nota_dia: nota, veredito: classificarVeredito(nota), alertas_seguranca: alertas };
}

module.exports = { resumirDia };