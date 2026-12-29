const PONTOS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
export const pontoCardinal = (graus) => PONTOS[Math.round(graus / 45) % 8];

export const DIRECOES = {
  onshore: { rotulo: 'Onshore', texto: 'Vem do mar em direção à praia' },
  'side-onshore': { rotulo: 'Side-onshore', texto: 'De lado, vindo do mar' },
  'side-shore': { rotulo: 'Side-shore', texto: 'Paralelo à praia' },
  'side-offshore': { rotulo: 'Side-offshore', texto: 'De lado, vindo da terra' },
  offshore: { rotulo: 'Offshore', texto: 'Vem da terra em direção ao mar' },
};

const NOMES16 = [
  'norte', 'norte-nordeste', 'nordeste', 'leste-nordeste', 'leste', 'leste-sudeste', 'sudeste', 'sul-sudeste',
  'sul', 'sul-sudoeste', 'sudoeste', 'oeste-sudoeste', 'oeste', 'oeste-noroeste', 'noroeste', 'norte-noroeste',
];

export const nomeDaDirecao = (graus) => NOMES16[Math.round((((graus % 360) + 360) % 360) / 22.5) % 16];