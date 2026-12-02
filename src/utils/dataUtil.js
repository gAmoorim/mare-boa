const OFFSET_FORTALEZA_MS = 3 * 3600000; // UTC-3, sem horário de verão

function inicioDoDiaFortaleza(agora = new Date()) {
  const local = new Date(agora.getTime() - OFFSET_FORTALEZA_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) + OFFSET_FORTALEZA_MS);
}

module.exports = { inicioDoDiaFortaleza };