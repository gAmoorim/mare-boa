import { useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/cliente.js';
import { useAuth } from '../contexto/AuthContext.jsx';
import PaginaAuth from '../componentes/PaginaAuth.jsx';
import Campo from '../componentes/Campo.jsx';
import '../estilos/auth.css';

export default function Codigo({ modo }) {
  const ehGoogle = modo === 'google';
  const { token, entrar } = useAuth();
  const navegar = useNavigate();
  const local = useLocation();
  const email = local.state?.email;
  const destino = local.state?.de ?? '/conta';
  const pedirCodigo = Boolean(local.state?.pedirCodigo);

  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [info, setInfo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [espera, setEspera] = useState(local.state?.codigoEnviado === false || pedirCodigo ? 0 : 60);
  const pediu = useRef(false);

  useEffect(() => {
    if (espera <= 0) return undefined;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  async function reenviar() {
    setErro('');
    setInfo('');
    try {
      await api('/auth/reenviar-codigo', {
        metodo: 'POST',
        corpo: { email, finalidade: ehGoogle ? 'login_google' : 'verificar_email' },
      });
      setInfo('Se o email estiver cadastrado, enviamos um novo código. Olhe também o spam.');
      setEspera(60);
    } catch (e) {
      setErro(e.message);
    }
  }

  // Vindo do login com a conta ainda não verificada: já pede um código novo
  useEffect(() => {
    if (!pedirCodigo || pediu.current || !email) return;
    pediu.current = true;
    reenviar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (token) return <Navigate to={destino} replace />;
  if (!email) return <Navigate to="/entrar" replace />;

  async function enviar(ev) {
    ev.preventDefault();
    if (!/^\d{6}$/.test(codigo)) return setErro('O código tem 6 números');

    setErro('');
    setOcupado(true);
    try {
      const r = await api(ehGoogle ? '/auth/google/confirmar' : '/auth/verificar-email', {
        metodo: 'POST',
        corpo: { email, codigo },
      });
      entrar(r.token, r.usuario);
      navegar(destino, { replace: true });
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  const semEnvio = local.state?.codigoEnviado === false && !info;

  return (
    <PaginaAuth
      titulo={ehGoogle ? 'Confirme com o código' : 'Confirme seu email'}
      subtitulo={`Digite o código de 6 números enviado para ${email}. Ele vale por 10 minutos. Olhe também a caixa de spam.`}
    >
      <form onSubmit={enviar} noValidate>
        {semEnvio && (
          <p className="auth__erro" role="alert">Não conseguimos enviar o código. Toque em «Reenviar código».</p>
        )}
        <Campo
          rotulo="Código"
          className="auth__codigo"
          valor={codigo}
          aoMudar={(v) => setCodigo(v.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          required
        />
        {info && <p className="auth__info" role="status">{info}</p>}
        {erro && <p className="auth__erro" role="alert">{erro}</p>}
        <button type="submit" className="auth__botao" disabled={ocupado}>{ocupado ? 'Confirmando…' : 'Confirmar'}</button>
      </form>

      <p className="auth__rodape">
        <button type="button" className="auth__link" onClick={reenviar} disabled={espera > 0}>
          {espera > 0 ? `Reenviar código (${espera}s)` : 'Reenviar código'}
        </button>
      </p>
    </PaginaAuth>
  );
}