const OFFSET_FORTALEZA_MS = 3 * 3600000; // UTC-3, sem horário de verão

function inicioDoDiaFortaleza(agora = new Date()) {
  const local = new Date(agora.getTime() - OFFSET_FORTALEZA_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) + OFFSET_FORTALEZA_MS);
}

const horaLocalFortaleza = (data) => {
  return new Date(new Date(data).getTime() - OFFSET_FORTALEZA_MS).getUTCHours();
}

const dataLocalFortaleza = (data) => {
  return new Date(new Date(data).getTime() - OFFSET_FORTALEZA_MS).toISOString().slice(0, 10);
}

// 'AAAA-MM-DD' -> meia-noite desse dia em Fortaleza (null se for inválida)
function inicioDoDiaPorData(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return null;
  const [a, m, d] = texto.split('-').map(Number)
  const utc = new Date(Date.UTC(a, m - 1, d))
  if (utc.getUTCFullYear() !== a || utc.getUTCMonth() !== m - 1 || utc.getUTCDate() !== d) return null;
  return new Date(utc.getTime() + OFFSET_FORTALEZA_MS)
}

module.exports = { inicioDoDiaFortaleza, horaLocalFortaleza, dataLocalFortaleza, inicioDoDiaPorData };