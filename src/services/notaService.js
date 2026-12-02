const {
  ehNulo, limitar, sePresente, interpolar, diferencaAngular, distanciaAteJanela,
} = require('../utils/scoringUtil');
const { PERFIS, DIRECAO_KITE, RAJADA_BASE_NOS } = require('../utils/perfisNotaUtil');

const temValor = (...valores) => valores.every((x) => !ehNulo(x));
const ehRaio = (h) => [95, 96, 99].includes(h.codigo_clima);

function pontuarChuva(h) {
  const porMm = sePresente(h.chuva_mm, (mm) => interpolar(mm, [[0, 1], [1, 0.7], [5, 0.2], [10, 0]]));
  const porProb = sePresente(h.probabilidade_chuva, (p) => interpolar(p, [[30, 1], [80, 0.5], [100, 0.4]]));
  if (porMm === null) return porProb;
  if (porProb === null) return porMm;
  return Math.min(porMm, porProb);
}

// Vento calmo é bom em qualquer direção; offshore leve é o melhor; onshore forte é o pior
function pontuarVentoSurf(h, angulo) {
  if (ehNulo(h.vento_nos)) return null;
  const v = h.vento_nos;
  const qualidadeOnshore = interpolar(v, [[0, 1], [5, 0.7], [10, 0.5], [15, 0.1], [25, 0]]);
  if (ehNulo(angulo)) return qualidadeOnshore; // sem direção, assume o pior caso
  const grauOffshore = interpolar(angulo, [[60, 0], [120, 1]]);
  const qualidadeOffshore = interpolar(v, [[0, 1], [12, 1], [25, 0.6]]);
  return grauOffshore * qualidadeOffshore + (1 - grauOffshore) * qualidadeOnshore;
}

function pontuarDirecaoSwell(h, praia) {
  const dir = h.direcao_swell_graus ?? h.direcao_onda_graus ?? null;
  const ini = praia.janela_swell_inicio_graus;
  const fim = praia.janela_swell_fim_graus;
  if (!temValor(dir, ini, fim)) return null;
  return limitar(1 - distanciaAteJanela(dir, ini, fim) / 30, 0, 1);
}

const SUBNOTAS = {
  kitesurf: (h, ctx, cfg) => ({
    vento: sePresente(h.vento_nos, (v) => interpolar(v, cfg.vento)),
    rajada: temValor(h.vento_nos, h.rajada_nos)
      ? interpolar(h.rajada_nos - h.vento_nos - ctx.rajadaBase, cfg.rajada)
      : null,
    direcao: sePresente(ctx.angulo, (a) => interpolar(a, DIRECAO_KITE)),
    ondas: sePresente(h.altura_onda_m, (m) => interpolar(m, cfg.ondas)),
    chuva: pontuarChuva(h),
  }),

  surf: (h, ctx, cfg) => ({
    altura: sePresente(h.altura_swell_m ?? h.altura_onda_m, (m) => interpolar(m, cfg.altura)),
    vento: pontuarVentoSurf(h, ctx.angulo),
    periodo: sePresente(h.periodo_swell_s ?? h.periodo_onda_s, (p) => interpolar(p, [[6, 0], [11, 1]])),
    direcao_swell: pontuarDirecaoSwell(h, ctx.praia),
  }),

  sup: (h, ctx, cfg) => ({
    vento: sePresente(h.vento_nos, (v) => interpolar(v, cfg.vento)),
    ondas: sePresente(h.altura_onda_m, (m) => interpolar(m, cfg.ondas)),
    direcao: temValor(ctx.angulo, h.vento_nos)
      ? 1 - (1 - interpolar(ctx.angulo, [[110, 1], [150, 0.2], [180, 0]])) * interpolar(h.vento_nos, [[3, 0], [8, 1]])
      : null,
    chuva: pontuarChuva(h),
    uv: sePresente(h.indice_uv, (uv) => interpolar(uv, [[0, 1], [8, 1], [11, 0.6], [14, 0.4]])),
  }),
};

const SEGURANCA = {
  kitesurf: (h, ctx, cfg) => {
    const alertas = [];
    const v = h.vento_nos;
    const r = h.rajada_nos;
    if (ehRaio(h)) alertas.push('raio');
    if (temValor(ctx.angulo, v) && ctx.angulo > 110 && v >= 10) alertas.push('vento_offshore_forte');
    if (temValor(v, r) && r - v - ctx.rajadaBase >= cfg.rajadaExcessoMax) alertas.push('rajadas_fortes');
    if (!ehNulo(v) && v > cfg.ventoMax) alertas.push('vento_acima_do_limite');
    if (!ehNulo(h.altura_onda_m) && h.altura_onda_m >= 3.5) alertas.push('onda_acima_do_limite');
    return alertas;
  },

  surf: (h, ctx, cfg) => {
    const alertas = [];
    if (ehRaio(h)) alertas.push('raio');
    if (temValor(ctx.angulo, h.vento_nos) && ctx.angulo > 110 && h.vento_nos >= 22) {
      alertas.push('vento_offshore_forte');
    }
    const altura = h.altura_swell_m ?? h.altura_onda_m;
    if (!ehNulo(altura) && altura >= cfg.ondaMax) alertas.push('onda_acima_do_limite');
    return alertas;
  },

  sup: (h, ctx) => {
    const alertas = [];
    if (ehRaio(h)) alertas.push('raio');
    if (temValor(ctx.angulo, h.vento_nos) && ctx.angulo > 110 && h.vento_nos >= 8) {
      alertas.push('vento_offshore_forte');
    }
    if (!ehNulo(h.vento_nos) && h.vento_nos >= 18) alertas.push('vento_acima_do_limite');
    if (!ehNulo(h.altura_onda_m) && h.altura_onda_m >= 1.5) alertas.push('onda_acima_do_limite');
    return alertas;
  },
};

// Fator sem dado é ignorado e os pesos restantes são reescalados
function combinar(subnotas, pesos) {
  let somaPesos = 0;
  let total = 0;
  for (const [nome, peso] of Object.entries(pesos)) {
    const valor = subnotas[nome];
    if (ehNulo(valor) || peso <= 0) continue;
    somaPesos += peso;
    total += peso * valor;
  }
  return somaPesos === 0 ? null : (total / somaPesos) * 100;
}

function classificarVeredito(nota) {
  if (nota >= 80) return 'otimo';
  if (nota >= 65) return 'bom';
  if (nota >= 45) return 'regular';
  if (nota >= 25) return 'fraco';
  return 'nao_recomendado';
}

const arredondarSubnotas = (subnotas) =>
  Object.fromEntries(
    Object.entries(subnotas).map(([k, v]) => [k, ehNulo(v) ? null : Math.round(v * 100) / 100])
  );

// hora: linha de previsoes_horarias | praia: linha de praias
function calcularNotaHora({ esporte, nivel = 'intermediario', praia, hora }) {
  const perfil = PERFIS[esporte];
  if (!perfil) throw new Error(`Esporte desconhecido: ${esporte}`);
  const cfg = perfil.niveis[nivel];
  if (!cfg) throw new Error(`Nível desconhecido: ${nivel}`);

  const angulo = ehNulo(hora.direcao_vento_graus)
    ? null
    : diferencaAngular(hora.direcao_vento_graus, praia.orientacao_costa_graus);
  const ctx = { angulo, praia, rajadaBase: praia.rajada_base_nos ?? RAJADA_BASE_NOS };

  const subnotas = SUBNOTAS[esporte](hora, ctx, cfg);
  const alertas = SEGURANCA[esporte](hora, ctx, cfg);
  const subnotasFinais = arredondarSubnotas(subnotas);

  let bruta = combinar(subnotas, perfil.pesos);
  const critico = subnotas[perfil.critico];
  if (bruta !== null && !ehNulo(critico)) bruta = Math.min(bruta, 30 + 70 * critico);
  const notaBruta = bruta === null ? null : Math.round(bruta);

  // Segurança vence tudo: anula a nota, mas guardamos a bruta para explicar
  if (alertas.length > 0) {
    return {
      nota: 0, veredito: 'nao_recomendado', bloqueada: true,
      alertas_seguranca: alertas, subnotas: subnotasFinais, nota_bruta: notaBruta,
    };
  }

  if (ehNulo(subnotas[perfil.critico]) || notaBruta === null) {
    return {
      nota: null, veredito: 'sem_dados', bloqueada: false,
      alertas_seguranca: [], subnotas: subnotasFinais, nota_bruta: null,
    };
  }

  return {
    nota: notaBruta, veredito: classificarVeredito(notaBruta), bloqueada: false,
    alertas_seguranca: [], subnotas: subnotasFinais, nota_bruta: notaBruta,
  };
}

module.exports = { calcularNotaHora, classificarVeredito };