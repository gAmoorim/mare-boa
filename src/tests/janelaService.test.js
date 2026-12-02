const test = require('node:test');
const assert = require('node:assert/strict');
const { resumirDia } = require('../services/janelaService');

// hora local de Fortaleza (UTC-3) em 02/12/2026
const h = (horaLocal, nota, extra = {}) => ({
  data_hora: new Date(Date.UTC(2026, 11, 2, horaLocal + 3)),
  nota, bloqueada: false, alertas_seguranca: [], ...extra,
});
const horaLocalDe = (data) => (data.getUTCHours() + 21) % 24;
const dia = (fn) => Array.from({ length: 13 }, (_, i) => h(5 + i, fn(5 + i)));

test('janela simples: 13h às 17h', () => {
  const r = resumirDia(dia((hr) => (hr >= 13 && hr <= 16 ? 80 : 20)));
  assert.equal(horaLocalDe(r.janela.inicio), 13);
  assert.equal(horaLocalDe(r.janela.fim), 17);
  assert.equal(r.janela.horas, 4);
  assert.equal(r.nota_dia, 80);
  assert.equal(r.veredito, 'otimo');
});

test('hora bloqueada quebra a janela', () => {
  const horas = dia((hr) => (hr >= 10 && hr <= 11 ? 70 : hr >= 13 && hr <= 15 ? 80 : 20));
  horas[12 - 5] = h(12, 0, { bloqueada: true, alertas_seguranca: ['raio'] });
  const r = resumirDia(horas);
  assert.equal(horaLocalDe(r.janela.inicio), 13);
  assert.equal(r.janela.horas, 3);
  assert.deepEqual(r.alertas_seguranca, ['raio']);
});

test('janela se estende para horas próximas da média', () => {
  const notas = { 10: 70, 11: 75, 12: 75, 13: 68 };
  const r = resumirDia(dia((hr) => notas[hr] ?? 20));
  assert.equal(r.janela.horas, 4);
  assert.equal(r.nota_dia, 72);
  assert.equal(horaLocalDe(r.janela.inicio), 10);
  assert.equal(horaLocalDe(r.janela.fim), 14);
});

test('sem janela: nota do dia limitada a 44', () => {
  const r = resumirDia(dia((hr) => (hr === 12 ? 70 : 20)));
  assert.equal(r.janela, null);
  assert.equal(r.nota_dia, 44);
  assert.equal(r.veredito, 'fraco');
});

test('todas as horas bloqueadas', () => {
  const horas = dia(() => 0).map((x) => ({ ...x, bloqueada: true, alertas_seguranca: ['raio'] }));
  const r = resumirDia(horas);
  assert.equal(r.nota_dia, 0);
  assert.equal(r.bloqueada, true);
  assert.equal(r.veredito, 'nao_recomendado');
  assert.deepEqual(r.alertas_seguranca, ['raio']);
});

test('sem dados', () => {
  const r = resumirDia(dia(() => null));
  assert.equal(r.janela, null);
  assert.equal(r.nota_dia, null);
  assert.equal(r.veredito, 'sem_dados');
});

test('horas fora da luz são ignoradas', () => {
  const r = resumirDia([h(2, 90), h(3, 90), h(19, 90)]);
  assert.equal(r.horas_avaliadas, 0);
  assert.equal(r.veredito, 'sem_dados');
});

test('aPartirDe ignora horas anteriores', () => {
  const r = resumirDia(dia(() => 80), { aPartirDe: h(10, 0).data_hora });
  assert.equal(horaLocalDe(r.janela.inicio), 10);
  assert.equal(r.janela.horas, 6);
});