import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/cliente.js';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const SRC = 'https://accounts.google.com/gsi/client';

function carregarScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((resolve, reject) => {
    let tag = document.querySelector(`script[src="${SRC}"]`);
    if (!tag) {
      tag = document.createElement('script');
      tag.src = SRC;
      tag.async = true;
      document.head.appendChild(tag);
    }
    tag.addEventListener('load', resolve, { once: true });
    tag.addEventListener('error', () => reject(new Error('falha ao carregar')), { once: true });
  });
}

// O Google devolve um id_token; a API confere e envia o código por email
export default function BotaoGoogle({ destino, aoErro, aoOcupar }) {
  const caixa = useRef(null);
  const navegar = useNavigate();
  const [falhou, setFalhou] = useState(false);
  const acoes = useRef({});

  useEffect(() => {
    acoes.current = { destino, aoErro, aoOcupar, navegar };
  });

  useEffect(() => {
    if (!CLIENT_ID) return undefined;
    let ativo = true;

    async function aoCredencial({ credential }) {
      const { aoErro: erro, aoOcupar: ocupar, navegar: ir, destino: de } = acoes.current;
      erro?.('');
      ocupar?.(true);
      try {
        const r = await api('/auth/google', { metodo: 'POST', corpo: { id_token: credential } });
        ir('/codigo-google', { state: { email: r.email, de } });
      } catch (e) {
        erro?.(e.message);
      } finally {
        ocupar?.(false);
      }
    }

    carregarScript()
      .then(() => {
        if (!ativo || !caixa.current) return;
        window.google.accounts.id.initialize({ client_id: CLIENT_ID, callback: aoCredencial });
        window.google.accounts.id.renderButton(caixa.current, {
          type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', locale: 'pt-BR', width: 280,
        });
      })
      .catch(() => { if (ativo) setFalhou(true); });

    return () => { ativo = false; };
  }, []);

  if (!CLIENT_ID) return null;
  if (falhou) return <p className="auth__nota">Não foi possível carregar o login com Google agora.</p>;
  return <div ref={caixa} className="auth__google" />;
}