// A API fica no mesmo endereço do site, em /api (proxy do Vite no desenvolvimento, rewrite da Vercel em produção).
// O cookie de sessão vai junto automaticamente; o JavaScript nunca o enxerga.
const BASE = import.meta.env.VITE_API_URL || '/api';

export const EVENTO_SESSAO_INVALIDA = 'mare-boa:sessao-invalida';

export class ErroApi extends Error {
  constructor(status, mensagem, dados = null) {
    super(mensagem);
    this.status = status;
    this.dados = dados;
  }
}

export async function api(caminho, { metodo = 'GET', corpo } = {}) {
  let resposta;
  try {
    resposta = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      credentials: 'same-origin',
      headers: corpo ? { 'Content-Type': 'application/json' } : {},
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ErroApi(0, 'Não foi possível falar com o servidor. Verifique sua conexão e tente de novo');
  }

  if (resposta.status === 204) return null;

  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    // Só os 401 de sessão vencida ou encerrada derrubam a sessão; um 401 de «senha incorreta» não
    if (resposta.status === 401 && dados?.sessao_invalida) {
      window.dispatchEvent(new Event(EVENTO_SESSAO_INVALIDA));
    }
    throw new ErroApi(resposta.status, dados?.erro ?? 'Algo deu errado. Tente de novo', dados);
  }
  return dados;
}