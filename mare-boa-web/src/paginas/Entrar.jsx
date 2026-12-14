import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/cliente.js';
import { useAuth } from '../contexto/AuthContext.jsx';
import PaginaAuth from '../componentes/PaginaAuth.jsx';
import Campo from '../componentes/Campo.jsx';
import BotaoGoogle from '../componentes/BotaoGoogle.jsx';
import { emailOk } from '../utils/validacao.js';
import '../estilos/auth.css';

export default function Entrar() {
  const { token, entrar } = useAuth();
  const navegar = useNavigate();
  const local = useLocation();
  const destino = local.state?.de ?? '/conta';

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  if (token) return <Navigate to={destino} replace />;

  async function enviar(ev) {
    ev.preventDefault();
    if (!emailOk(email)) return setErro('Informe um email válido');
    if (!senha) return setErro('Informe a senha');

    setErro('');
    setOcupado(true);
    try {
      const r = await api('/login', { metodo: 'POST', corpo: { email: email.trim(), senha } });
      entrar(r.token, r.usuario);
      navegar(destino, { replace: true });
    } catch (e) {
      if (e.dados?.email_nao_verificado) {
        navegar('/verificar-email', { state: { email: email.trim(), pedirCodigo: true, de: destino } });
        return;
      }
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <PaginaAuth titulo="Entrar" subtitulo="Para criar e gerenciar seus alertas de boas condições.">
      <form onSubmit={enviar} noValidate>
        {local.state?.aviso && <p className="auth__info" role="status">{local.state.aviso}</p>}
        <Campo rotulo="Email" tipo="email" valor={email} aoMudar={setEmail} autoComplete="email" required />
        <Campo rotulo="Senha" tipo="password" valor={senha} aoMudar={setSenha} autoComplete="current-password" required />
        {erro && <p className="auth__erro" role="alert">{erro}</p>}
        <button type="submit" className="auth__botao" disabled={ocupado}>{ocupado ? 'Entrando…' : 'Entrar'}</button>
      </form>

      <p className="auth__rodape">
        <Link to="/recuperar-senha">Esqueci a senha</Link>
      </p>

      <div className="auth__ou">ou</div>
      <BotaoGoogle destino={destino} aoErro={setErro} aoOcupar={setOcupado} />

      <p className="auth__rodape">
        Ainda não tem conta? <Link to="/criar-conta">Criar conta</Link>
      </p>
    </PaginaAuth>
  );
}