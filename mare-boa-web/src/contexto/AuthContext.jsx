import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, EVENTO_SESSAO_INVALIDA } from '../api/cliente.js';

const CHAVE_AVISO = 'mare-boa:logado';
const CHAVE_ANTIGA = 'mare-boa:sessao';
const Contexto = createContext(null);

// Guarda só um aviso de "tem sessão" (sem token), para não chamar a API à toa quando o visitante nunca entrou
function lerAviso() {
  try {
    return localStorage.getItem(CHAVE_AVISO) === '1';
  } catch {
    return false;
  }
}

function gravarAviso(logado) {
  try {
    if (logado) localStorage.setItem(CHAVE_AVISO, '1');
    else localStorage.removeItem(CHAVE_AVISO);
  } catch {
    // sem armazenamento: a conferência acontece só quando o usuário entra
  }
}

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [verificando, setVerificando] = useState(lerAviso);

  const entrar = useCallback((dados) => {
    gravarAviso(true);
    setUsuario(dados);
  }, []);

  // Encerra só neste navegador (o cookie vence sozinho ou é apagado pela API)
  const sair = useCallback(() => {
    gravarAviso(false);
    setUsuario(null);
  }, []);

  // Sair de verdade: a API invalida a sessão e apaga o cookie
  const encerrar = useCallback(async () => {
    try {
      await api('/auth/sair', { metodo: 'POST' });
    } catch {
      // sem rede ou sessão já inválida: encerra do mesmo jeito aqui
    }
    sair();
  }, [sair]);

  // Atualiza os dados do usuário (por exemplo, o nome)
  const atualizarUsuario = useCallback((dados) => {
    setUsuario((atual) => (atual ? { ...atual, ...dados } : atual));
  }, []);

  // Qualquer chamada recusada por sessão encerrada ou vencida derruba a sessão aqui
  useEffect(() => {
    window.addEventListener(EVENTO_SESSAO_INVALIDA, sair);
    return () => window.removeEventListener(EVENTO_SESSAO_INVALIDA, sair);
  }, [sair]);

  // Ao abrir o site, o cookie (se existir) diz quem está logado
  useEffect(() => {
    try {
      localStorage.removeItem(CHAVE_ANTIGA); // token da versão anterior
    } catch {
      // ignora
    }
    if (!lerAviso()) return undefined;

    let cancelado = false;
    api('/usuarios/me')
      .then((eu) => { if (!cancelado) setUsuario(eu); })
      .catch((erro) => { if (erro.status === 401) gravarAviso(false); })
      .finally(() => { if (!cancelado) setVerificando(false); });

    return () => { cancelado = true; };
  }, []);

  const valor = useMemo(
    () => ({ usuario, verificando, entrar, sair, encerrar, atualizarUsuario }),
    [usuario, verificando, entrar, sair, encerrar, atualizarUsuario],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(Contexto);
}