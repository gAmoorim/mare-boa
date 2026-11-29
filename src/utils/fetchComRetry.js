const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Repete em erro de rede, timeout, 429 e 5xx, com backoff exponencial + jitter.
// Outros 4xx não adiantam repetir.
async function fetchJsonComRetry(url, { tentativas = 3, timeoutMs = 8000, baseMs = 1000 } = {}) {
  let ultimoErro;

  for (let i = 1; i <= tentativas; i++) {
    try {
      const resposta = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });

      if (resposta.ok) return { dados: await resposta.json(), tentativas: i };

      const erroHttp = new Error(`HTTP ${resposta.status}`);
      if (resposta.status !== 429 && resposta.status < 500) {
        erroHttp.tentativas = i;
        erroHttp.naoRepetir = true;
        throw erroHttp;
      }
      ultimoErro = erroHttp;
    } catch (erro) {
      if (erro.naoRepetir) throw erro;
      ultimoErro = erro;
    }

    if (i < tentativas) {
      await esperar(baseMs * 2 ** (i - 1) + Math.random() * 250);
    }
  }

  ultimoErro.tentativas = tentativas;
  throw ultimoErro;
}

module.exports = { fetchJsonComRetry };