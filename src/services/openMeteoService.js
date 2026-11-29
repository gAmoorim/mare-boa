const { z } = require('zod');
const { fetchJsonComRetry } = require('../utils/fetchComRetry');

const URL_CLIMA = 'https://api.open-meteo.com/v1/forecast';
const URL_MAR = 'https://marine-api.open-meteo.com/v1/marine';

const VARIAVEIS_CLIMA = [
  'wind_speed_10m', 'wind_gusts_10m', 'wind_direction_10m', 'temperature_2m',
  'precipitation', 'precipitation_probability', 'uv_index', 'weather_code',
];
const VARIAVEIS_MAR = [
  'wave_height', 'wave_period', 'wave_direction',
  'swell_wave_height', 'swell_wave_period', 'swell_wave_direction',
  'sea_level_height_msl',
];

const serie = z.array(z.number().nullable());
const montarSchema = (variaveis) =>
  z.object({
    hourly: z.object({
      time: z.array(z.number()),
      ...Object.fromEntries(variaveis.map((v) => [v, serie])),
    }),
  });

async function buscarSeries({ url, variaveis, praias, extras = {} }) {
  const params = new URLSearchParams({
    latitude: praias.map((p) => Number(p.latitude)).join(','),
    longitude: praias.map((p) => Number(p.longitude)).join(','),
    hourly: variaveis.join(','),
    timezone: 'America/Fortaleza',
    timeformat: 'unixtime',
    forecast_days: '7',
    ...extras,
  });

  const { dados, tentativas } = await fetchJsonComRetry(`${url}?${params}`);

  // Com várias coordenadas a API devolve um array (na mesma ordem); com uma, um objeto
  const lista = Array.isArray(dados) ? dados : [dados];
  if (lista.length !== praias.length) {
    throw new Error(`Resposta com ${lista.length} locais, esperado ${praias.length}`);
  }

  const schema = montarSchema(variaveis);
  const respostas = lista.map((item) => {
    const resultado = schema.safeParse(item);
    if (!resultado.success) throw new Error('Resposta inválida do Open-Meteo');
    return resultado.data.hourly;
  });

  return { respostas, tentativas };
}

const valor = (lista, i) => lista[i] ?? null;

async function buscarClima(praias) {
  const { respostas, tentativas } = await buscarSeries({
    url: URL_CLIMA,
    variaveis: VARIAVEIS_CLIMA,
    praias,
    extras: { wind_speed_unit: 'kn' },
  });

  const agora = new Date();
  const linhas = [];
  respostas.forEach((h, idx) => {
    h.time.forEach((t, i) => {
      linhas.push({
        praia_id: praias[idx].id,
        data_hora: new Date(t * 1000),
        vento_nos: valor(h.wind_speed_10m, i),
        rajada_nos: valor(h.wind_gusts_10m, i),
        direcao_vento_graus: valor(h.wind_direction_10m, i),
        temperatura_c: valor(h.temperature_2m, i),
        chuva_mm: valor(h.precipitation, i),
        probabilidade_chuva: valor(h.precipitation_probability, i),
        indice_uv: valor(h.uv_index, i),
        codigo_clima: valor(h.weather_code, i),
        clima_atualizado_em: agora,
      });
    });
  });

  return { linhas, tentativas };
}

async function buscarMar(praias) {
  const { respostas, tentativas } = await buscarSeries({
    url: URL_MAR,
    variaveis: VARIAVEIS_MAR,
    praias,
  });

  const agora = new Date();
  const linhas = [];
  respostas.forEach((h, idx) => {
    h.time.forEach((t, i) => {
      linhas.push({
        praia_id: praias[idx].id,
        data_hora: new Date(t * 1000),
        altura_onda_m: valor(h.wave_height, i),
        periodo_onda_s: valor(h.wave_period, i),
        direcao_onda_graus: valor(h.wave_direction, i),
        altura_swell_m: valor(h.swell_wave_height, i),
        periodo_swell_s: valor(h.swell_wave_period, i),
        direcao_swell_graus: valor(h.swell_wave_direction, i),
        nivel_mar_m: valor(h.sea_level_height_msl, i),
        mar_atualizado_em: agora,
      });
    });
  });

  return { linhas, tentativas };
}

module.exports = { buscarClima, buscarMar };