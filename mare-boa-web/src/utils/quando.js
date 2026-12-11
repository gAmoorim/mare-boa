import { horaFortaleza } from './formato.js';

const FUSO = 'America/Fortaleza';
const fmtData = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO });
const fmtDiaCurto = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', timeZone: FUSO });
const fmtDiaLongo = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: FUSO });

function hojeEmFortaleza() {
  const [a, m, d] = fmtData.format(new Date()).split('-').map(Number);
  return { a, m, d };
}

export function proximosDias(quantidade = 7) {
  const { a, m, d } = hojeEmFortaleza();
  return Array.from({ length: quantidade }, (_, i) => {
    const meioDia = new Date(Date.UTC(a, m - 1, d + i, 15)); // 12h em Fortaleza
    return {
      indice: i,
      rotulo: i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : fmtDiaCurto.format(meioDia).replace('.', ''),
    };
  });
}

// dia: 0 = hoje; hora: 0 a 23 no horário de Fortaleza (UTC-3, sem horário de verão)
export function isoDoHorario(dia, hora) {
  const { a, m, d } = hojeEmFortaleza();
  return new Date(Date.UTC(a, m - 1, d + dia, hora + 3)).toISOString();
}

export const descreverHorario = (iso) => `${fmtDiaLongo.format(new Date(iso))}, ${horaFortaleza(iso)}h`;