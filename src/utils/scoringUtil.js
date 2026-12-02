const ehNulo = (x) => x === null || x === undefined || Number.isNaN(x)
const limitar = (x, min, max) => Math.min(max, Math.max(min, x))
const sePresente = (x, fn) => (ehNulo(x) ? null : fn(x))

// Interpolação linear entre pontos [[x, y], ...] (x crescente).
// Fora do intervalo, repete o valor da ponta.

function interpolar(x, pontos) {
    const primeiro = pontos[0]
    const ultimo = pontos[pontos.length - 1]
    if (x <= primeiro[0]) return primeiro[1]
    if (x >= ultimo[0]) return ultimo[1]
    for (let i = 1; i < pontos.length; i++) {
        const [x0, y0] = pontos[i - 1];
        const [x1, y1] = pontos[i];
        if (x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    }
    return ultimo[1];
}

// Menor diferença entre dois ângulos (0 a 180), cruzando o norte corretamente
function diferencaAngular(a,b) {
    const d = Math.abs(a - b) % 360;
    return d > 180 ? 360 - d : d;
}

// Ângulo entre o vento (direção DE ONDE vem) e a orientação da praia:
// 0 = onshore, 90 = side-shore, 180 = offshore

function classificarDirecao(angulo) {
  if (ehNulo(angulo)) return null;
  if (angulo <= 30) return 'onshore';
  if (angulo <= 75) return 'side-onshore';
  if (angulo <= 105) return 'side-shore';
  if (angulo <= 150) return 'side-offshore';
  return 'offshore';
}

//Janela de direções (pode cruzar o norte, ex: 320 a 100)
function dentroDaJanela(dir, inicio, fim) {
    return inicio <= fim ? dir >= inicio && dir <= fim : dir >= inicio || dir <= fim
}

function distanciaAteJanela(dir, inicio, fim) {
    if (dentroDaJanela(dir, inicio, fim)) return 0;
    return Math.min(diferencaAngular(dir, inicio), diferencaAngular(dir, fim))
}

module.exports = {
  ehNulo, limitar, sePresente, interpolar, diferencaAngular,
  classificarDirecao, dentroDaJanela, distanciaAteJanela,
}