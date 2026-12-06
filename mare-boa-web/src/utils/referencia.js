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