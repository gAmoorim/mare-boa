const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

export const EVENTO_SESSAO_INVALIDA = 'mare-boa:sessao-invalida';

export class ErroApi extends Error {
  constructor(status, mensagem, dados = null) {
    super(mensagem);
    this.status = status;
    this.dados = dados;
  }
}

export async function api(caminho, { metodo = 'GET', corpo, token } = {}) {
  let resposta;
  try {
    resposta = await fetch(`${BASE}${caminho}`, {
      method: metodo,
      headers: {
        ...(corpo ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    throw new ErroApi(0, 'Não foi possível falar com o servidor. Verifique sua conexão e tente de novo');
  }

  if (resposta.status === 204) return null;

  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) {
    // Só os 401 de token vencido ou encerrado derrubam a sessão; um 401 de «senha incorreta» não
    if (token && resposta.status === 401 && dados?.sessao_invalida) {
      window.dispatchEvent(new Event(EVENTO_SESSAO_INVALIDA));
    }
    throw new ErroApi(resposta.status, dados?.erro ?? 'Algo deu errado. Tente de novo', dados);
  }
  return dados;
}