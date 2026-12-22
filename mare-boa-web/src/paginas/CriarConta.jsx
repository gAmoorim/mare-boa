import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api/cliente.js';
import { useAuth } from '../contexto/AuthContext.jsx';
import PaginaAuth from '../componentes/PaginaAuth.jsx';
import Campo from '../componentes/Campo.jsx';
import BotaoGoogle from '../componentes/BotaoGoogle.jsx';
import { emailOk, senhaOk, MSG_SENHA } from '../utils/validacao.js';
import '../estilos/auth.css';

export default function CriarConta() {
  const { usuario } = useAuth();
  const navegar = useNavigate();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  if (usuario) return <Navigate to="/conta" replace />;

  async function enviar(ev) {
    ev.preventDefault();
    if (!nome.trim()) return setErro('Informe seu nome');
    if (!emailOk(email)) return setErro('Informe um email válido');
    if (!senhaOk(senha)) return setErro(MSG_SENHA);

    setErro('');
    setOcupado(true);
    try {
      const r = await api('/usuarios/registro', {
        metodo: 'POST',
        corpo: { nome: nome.trim(), email: email.trim(), senha },
      });
      navegar('/verificar-email', { state: { email: email.trim(), codigoEnviado: r.codigo_enviado } });
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <PaginaAuth titulo="Criar conta" subtitulo="Enviaremos um código de 6 números para confirmar o seu email.">
      <form onSubmit={enviar} noValidate>
        <Campo rotulo="Nome" valor={nome} aoMudar={setNome} autoComplete="name" maxLength={100} required />
        <Campo rotulo="Email" tipo="email" valor={email} aoMudar={setEmail} autoComplete="email" required />
        <Campo
          rotulo="Senha"
          tipo="password"
          valor={senha}
          aoMudar={setSenha}
          autoComplete="new-password"
          required
        />
        {erro && <p className="auth__erro" role="alert">{erro}</p>}
        <button type="submit" className="auth__botao" disabled={ocupado}>{ocupado ? 'Criando…' : 'Criar conta'}</button>
      </form>

      <div className="auth__ou">ou</div>
      <BotaoGoogle destino="/conta" aoErro={setErro} aoOcupar={setOcupado} />

      <p className="auth__rodape">
        Já tem conta? <Link to="/entrar">Entrar</Link>
      </p>
    </PaginaAuth>
  );
}