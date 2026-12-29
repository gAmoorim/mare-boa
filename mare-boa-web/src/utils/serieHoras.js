const FUSO = 'America/Fortaleza';
const fmtData = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO });
const fmtDia = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', timeZone: FUSO });
const fmtHora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', hourCycle: 'h23', timeZone: FUSO });

export const num = (valor, casas = 0) =>
  valor.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });

// Agrupa as horas da previsão por dia no fuso de Fortaleza
export function agruparPorDia(horas) {
  const mapa = new Map();
  for (const h of horas) {
    const chave = fmtData.format(new Date(h.data_hora));
    if (!mapa.has(chave)) mapa.set(chave, []);
    mapa.get(chave).push(h);
  }
  return [...mapa.entries()].map(([chave, itens], i) => ({
    chave,
    rotulo: i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : fmtDia.format(new Date(itens[0].data_hora)).replace('.', ''),
    horas: itens,
  }));
}

// Uma linha por hora, com os nomes que os gráficos usam
export function linhasDoGrafico(horas) {
  return horas.map((h) => {
    const hora = Number(fmtHora.format(new Date(h.data_hora)));
    return {
      rotulo: `${hora}h`,
      hora,
      vento: h.vento_nos,
      rajada: h.rajada_nos,
      onda: h.onda.altura_m,
      periodo: h.onda.periodo_s,
      mare: h.nivel_mar_m,
      chuva: h.chuva_mm,
      prob: h.probabilidade_chuva,
      temp: h.temperatura_c,
      uv: h.indice_uv,
      nota: h.nota,
      veredito: h.veredito,
      bloqueada: h.bloqueada,
    };
  });
}

// Maior ou menor valor de uma série, com a hora em que ocorre
export function extremo(linhas, chave, tipo = 'max') {
  let melhor = null;
  for (const l of linhas) {
    const v = l[chave];
    if (v === null || v === undefined) continue;
    if (melhor === null || (tipo === 'max' ? v > melhor.valor : v < melhor.valor)) {
      melhor = { valor: v, rotulo: l.rotulo };
    }
  }
  return melhor;
}