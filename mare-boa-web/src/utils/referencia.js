import { faixaJanela, horaFortaleza } from './formato.js';

// De dia, vale a nota de agora e a janela de hoje. À noite, vale o resumo de amanhã.
export function referenciaDaPraia(p, luz) {
  const dia = luz ? p.hoje : p.amanha;
  return {
    nota: luz ? p.nota : dia.nota_dia,
    veredito: luz ? p.veredito : dia.veredito,
    bloqueada: luz ? p.bloqueada : dia.bloqueada,
    janela: dia.janela,
    quando: luz ? 'hoje' : 'amanhã',
  };
}

const pontos = (r) => (r.nota === null || r.nota === undefined ? -2 : r.bloqueada ? -1 : r.nota);

export function prepararLista(praias, luz) {
  return praias
    .map((praia) => ({ praia, ref: referenciaDaPraia(praia, luz) }))
    .sort((a, b) => pontos(b.ref) - pontos(a.ref));
}

// A partir das 17h não cabem mais 2 horas de luz (o dia avaliado vai até as 18h)
const HORA_LIMITE_JANELA = 17;

function motivoSemJanela(dia, quando, tarde) {
  if (tarde) return 'Já é tarde para uma janela hoje';
  if (dia.veredito === 'sem_dados') return `Sem dados para ${quando}`;
  if (dia.bloqueada) return `Condições bloqueadas por segurança ${quando}`;
  return `Nenhuma janela de 2 horas seguidas com boa nota ${quando}`;
}

// Devolve as linhas de texto sobre a janela de uma praia
export function linhasDeJanela(praia, luz) {
  const quando = luz ? 'hoje' : 'amanhã';
  const dia = luz ? praia.hoje : praia.amanha;
  const tarde = luz && horaFortaleza(new Date()) >= HORA_LIMITE_JANELA;

  if (dia.janela) return [`Melhor janela ${quando}: ${faixaJanela(dia.janela)}`];

  const linhas = [motivoSemJanela(dia, quando, tarde)];
  if (luz && praia.amanha.janela) linhas.push(`Amanhã: ${faixaJanela(praia.amanha.janela)}`);
  return linhas;
}