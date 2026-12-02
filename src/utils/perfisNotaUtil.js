// direção relativa do vento (ângulo → sub-nota) para kitesurf
const DIRECAO_KITE = [[0, 0.85], [45, 1], [75, 1], [100, 0.6], [120, 0.2], [150, 0]];
const RAJADA_BASE_NOS = 13;

const SUP_PADRAO = {
    vento: [[0, 1], [8, 1], [12, 0.5], [18, 0.1], [24, 0]],
    ondas: [[0, 1], [0.4, 1], [1.2, 0.1], [1.6, 0]]
};

// Maré fica fora dos pesos no MVP. Os pesos são normalizados na soma.
const PERFIS = {
    kitesurf: {
        critico: 'vento',
        pesos: { vento: 0.40, rajada: 0.15, direcao: 0.20, ondas: 0.10, chuva: 0.10 },
        niveis: {
            iniciante: {
                vento: [[8, 0], [12, 1], [20, 1], [28, 0]],
                rajada: [[0, 1], [5, 0]],
                rajadaExcessoMax: 6,
                ondas: [[0, 1], [1, 1], [2, 0]],
                ventoMax: 28,
            },
            intermediario: {
                vento: [[8, 0], [15, 1], [25, 1], [35, 0]],
                rajada: [[1, 1], [7, 0]],
                rajadaExcessoMax: 8,
                ondas: [[0, 0.8], [0.5, 0.8], [0.8, 1], [1.5, 1], [3, 0]],
                ventoMax: 35,
            },
            avancado: {
                vento: [[10, 0], [16, 1], [30, 1], [40, 0]],
                rajada: [[2, 1], [9, 0]],
                rajadaExcessoMax: 10,
                ondas: [[0, 0.7], [0.5, 0.8], [1, 1], [2.5, 1], [4, 0]],
                ventoMax: 40,
            },
        },
    },
    surf: {
        critico: 'altura',
        pesos: {altura: 0.30, vento: 0.25, periodo: 0.20, direcao_swell: 0.20},
        niveis: {
            iniciante: { altura: [[0.3, 0], [0.5, 1], [1.0, 1], [1.5, 0]], ondaMax: 2.0 },
            intermediario: { altura: [[0.6, 0], [1.0, 1], [2.0, 1], [3.0, 0]], ondaMax: 3.5 },
            avancado: { altura: [[1.0, 0], [1.5, 1], [3.0, 1], [4.5, 0]], ondaMax: 5.0 },
        },
    },
    sup: {
        critico: 'vento',
        pesos: {vento: 0.40, ondas: 0.25, direcao: 0.15, chuva: 0.10, uv: 0.05},
        niveis: {
            iniciante: {
                vento: [[0, 1], [6, 1], [10, 0.5], [14, 0]],
                ondas: [[0, 1], [0.3, 1], [0.8, 0.1], [1.1, 0]],
            },
            intermediario: SUP_PADRAO,
            avancado: SUP_PADRAO
        }
    }
}

module.exports = { PERFIS, DIRECAO_KITE, RAJADA_BASE_NOS };