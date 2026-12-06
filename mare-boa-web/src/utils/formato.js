const FUSO = 'America/Fortaleza';

export function horaFortaleza(iso) {
  return Number(
    new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', hourCycle: 'h23', timeZone: FUSO }).format(new Date(iso))
  );
}

export const faixaJanela = (j) => `${horaFortaleza(j.inicio)}h às ${horaFortaleza(j.fim)}h`;

export function haQuanto(iso) {
  if (!iso) return null;
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (min < 2) return 'agora há pouco';
  if (min < 60) return `há ${min} minutos`;
  const h = Math.round(min / 60);
  if (h < 48) return `há ${h} ${h === 1 ? 'hora' : 'horas'}`;
  return `há ${Math.round(h / 24)} dias`;
}