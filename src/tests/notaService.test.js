const test = require('node:test');
const assert = require('node:assert/strict');
const { interpolar, diferencaAngular } = require('../utils/scoringUtil');
const { calcularNotaHora } = require('../services/notaService');

const praia = { orientacao_costa_graus: 20, janela_swell_inicio_graus: 320, janela_swell_fim_graus: 100 };

const horaKite = (extra = {}) => ({
  vento_nos: 20, rajada_nos: 24, direcao_vento_graus: 70, altura_onda_m: 0.8,
  chuva_mm: 0, probabilidade_chuva: 10, codigo_clima: 1, ...extra,
});
const horaSurf = (extra = {}) => ({
  altura_swell_m: 1.5, periodo_swell_s: 12, direcao_swell_graus: 30,
  vento_nos: 6, direcao_vento_graus: 200, codigo_clima: 1, ...extra,
});
const horaSup = (extra = {}) => ({
  vento_nos: 5, direcao_vento_graus: 70, altura_onda_m: 0.2,
  chuva_mm: 0, probabilidade_chuva: 10, indice_uv: 5, codigo_clima: 1, ...extra,
});

test('interpolar: trapézio', () => {
  const p = [[8, 0], [15, 1], [25, 1], [35, 0]];
  assert.equal(interpolar(4, p), 0);
  assert.equal(interpolar(11.5, p), 0.5);
  assert.equal(interpolar(20, p), 1);
  assert.equal(interpolar(40, p), 0);
});

test('diferencaAngular cruza o norte', () => {
  assert.equal(diferencaAngular(350, 10), 20);
});

test('kitesurf: condição ideal é ótimo', () => {
  const r = calcularNotaHora({ esporte: 'kitesurf', praia, hora: horaKite() });
  assert.equal(r.nota, 100);
  assert.equal(r.veredito, 'otimo');
  assert.equal(r.bloqueada, false);
});

test('kitesurf: sem vento a nota tem teto de 30', () => {
  const r = calcularNotaHora({ esporte: 'kitesurf', praia, hora: horaKite({ vento_nos: 4, rajada_nos: 5 }) });
  assert.ok(r.nota <= 30);
  assert.equal(r.bloqueada, false);
});

test('kitesurf: vento offshore forte bloqueia', () => {
  const r = calcularNotaHora({ esporte: 'kitesurf', praia, hora: horaKite({ direcao_vento_graus: 200 }) });
  assert.equal(r.bloqueada, true);
  assert.equal(r.nota, 0);
  assert.equal(r.veredito, 'nao_recomendado');
  assert.ok(r.alertas_seguranca.includes('vento_offshore_forte'));
  assert.ok(r.nota_bruta > 0);
});

test('kitesurf: rajadas muito acima do padrão do modelo bloqueiam', () => {
  const r = calcularNotaHora({ esporte: 'kitesurf', praia, hora: horaKite({ vento_nos: 15, rajada_nos: 37 }) });
  assert.ok(r.alertas_seguranca.includes('rajadas_fortes'));
});

test('kitesurf: nota não tem salto brusco perto do limite de vento', () => {
  const a = calcularNotaHora({ esporte: 'kitesurf', praia, hora: horaKite({ vento_nos: 9.3, rajada_nos: 13 }) });
  const b = calcularNotaHora({ esporte: 'kitesurf', praia, hora: horaKite({ vento_nos: 9.5, rajada_nos: 13 }) });
  assert.ok(Math.abs(b.nota - a.nota) <= 5);
});

test('kitesurf: rajada típica do modelo (vento + 13) não bloqueia', () => {
  const r = calcularNotaHora({ esporte: 'kitesurf', praia, hora: horaKite({ vento_nos: 18, rajada_nos: 31 }) });
  assert.equal(r.bloqueada, false);
});

test('raio bloqueia qualquer esporte', () => {
  const r = calcularNotaHora({ esporte: 'surf', praia, hora: horaSurf({ codigo_clima: 95 }) });
  assert.equal(r.bloqueada, true);
  assert.ok(r.alertas_seguranca.includes('raio'));
});

test('dado crítico ausente vira sem_dados', () => {
  const r = calcularNotaHora({ esporte: 'kitesurf', praia, hora: horaKite({ vento_nos: null }) });
  assert.equal(r.nota, null);
  assert.equal(r.veredito, 'sem_dados');
});

test('surf: swell na janela, período longo e vento offshore leve é ótimo', () => {
  const r = calcularNotaHora({ esporte: 'surf', praia, hora: horaSurf() });
  assert.equal(r.veredito, 'otimo');
});

test('surf: janela de swell que cruza o norte', () => {
  const dentro = calcularNotaHora({ esporte: 'surf', praia, hora: horaSurf({ direcao_swell_graus: 350 }) });
  const fora = calcularNotaHora({ esporte: 'surf', praia, hora: horaSurf({ direcao_swell_graus: 200 }) });
  assert.equal(dentro.subnotas.direcao_swell, 1);
  assert.equal(fora.subnotas.direcao_swell, 0);
});

test('sup: mar calmo e vento fraco é ótimo', () => {
  const r = calcularNotaHora({ esporte: 'sup', praia, hora: horaSup() });
  assert.equal(r.veredito, 'otimo');
});

test('sup: vento acima do limite bloqueia', () => {
  const r = calcularNotaHora({ esporte: 'sup', praia, hora: horaSup({ vento_nos: 20 }) });
  assert.equal(r.bloqueada, true);
  assert.ok(r.alertas_seguranca.includes('vento_acima_do_limite'));
});