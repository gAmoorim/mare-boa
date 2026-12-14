import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../api/cliente.js';

const CHAVE = 'mare-boa:sessao';
const Contexto = createContext(null);

function lerSessao() {
  try {
    const salva = JSON.parse(localStorage.getItem(CHAVE));
    return salva?.token ? salva : null;
  } catch {
    return null;
  }
}

function gravarSessao(sessao) {
  try {
    if (sessao) localStorage.setItem(CHAVE, JSON.stringify(sessao));
    else localStorage.removeItem(CHAVE);
  } catch {
    // sem armazenamento: a sessão vale só nesta visita
  }
}

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(lerSessao);
  const [verificando, setVerificando] = useState(() => Boolean(lerSessao()));

  const entrar = useCallback((token, usuario) => {
    const nova = { token, usuario };
    gravarSessao(nova);
    setSessao(nova);
  }, []);

  const sair = useCallback(() => {
    gravarSessao(null);
    setSessao(null);
  }, []);

  // Atualiza os dados do usuário (por exemplo, o nome) sem trocar o token
  const atualizarUsuario = useCallback((dados) => {
    setSessao((atual) => {
      if (!atual) return atual;
      const nova = { token: atual.token, usuario: { ...atual.usuario, ...dados } };
      gravarSessao(nova);
      return nova;
    });
  }, []);

  // Ao abrir o site, confere se o token guardado ainda vale
  useEffect(() => {
    const salva = lerSessao();
    if (!salva) return undefined;
    let cancelado = false;

    api('/usuarios/me', { token: salva.token })
      .then((eu) => { if (!cancelado) entrar(salva.token, eu); })
      .catch((erro) => { if (!cancelado && erro.status === 401) sair(); })
      .finally(() => { if (!cancelado) setVerificando(false); });

    return () => { cancelado = true; };
  }, [entrar, sair]);

  const valor = useMemo(
    () => ({ token: sessao?.token ?? null, usuario: sessao?.usuario ?? null, verificando, entrar, sair, atualizarUsuario }),
    [sessao, verificando, entrar, sair, atualizarUsuario],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(Contexto);
}