import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/cliente.js';
import PaginaAuth from '../componentes/PaginaAuth.jsx';
import Campo from '../componentes/Campo.jsx';
import { emailOk, senhaOk, MSG_SENHA } from '../utils/validacao.js';
import '../estilos/auth.css';

export default function RecuperarSenha() {
  const navegar = useNavigate();
  const [etapa, setEtapa] = useState(1);
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [info, setInfo] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [espera, setEspera] = useState(0);

  useEffect(() => {
    if (espera <= 0) return undefined;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  async function pedirCodigo(ev) {
    ev?.preventDefault();
    if (!emailOk(email)) return setErro('Informe um email válido');

    setErro('');
    setInfo('');
    setOcupado(true);
    try {
      await api('/auth/esqueci-senha', { metodo: 'POST', corpo: { email: email.trim() } });
      setEtapa(2);
      setInfo('Se o email estiver cadastrado, enviamos um código. Olhe também o spam.');
      setEspera(60);
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  async function redefinir(ev) {
    ev.preventDefault();
    if (!/^\d{6}$/.test(codigo)) return setErro('O código tem 6 números');
    if (!senhaOk(senha)) return setErro(MSG_SENHA);

    setErro('');
    setOcupado(true);
    try {
      await api('/auth/redefinir-senha', {
        metodo: 'POST',
        corpo: { email: email.trim(), codigo, nova_senha: senha },
      });
      navegar('/entrar', { replace: true, state: { aviso: 'Senha definida. Entre com a nova senha.' } });
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  if (etapa === 1) {
    return (
      <PaginaAuth
        titulo="Esqueci a senha"
        subtitulo="Enviaremos um código para o seu email. Se você entra só com o Google, use esta tela para criar uma senha."
      >
        <form onSubmit={pedirCodigo} noValidate>
          <Campo rotulo="Email" tipo="email" valor={email} aoMudar={setEmail} autoComplete="email" required />
          {erro && <p className="auth__erro" role="alert">{erro}</p>}
          <button type="submit" className="auth__botao" disabled={ocupado}>{ocupado ? 'Enviando…' : 'Enviar código'}</button>
        </form>
        <p className="auth__rodape"><Link to="/entrar">Voltar para entrar</Link></p>
      </PaginaAuth>
    );
  }

  return (
    <PaginaAuth titulo="Nova senha" subtitulo={`Digite o código enviado para ${email} e escolha a nova senha.`}>
      <form onSubmit={redefinir} noValidate>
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
        <Campo
          rotulo="Nova senha"
          tipo="password"
          valor={senha}
          aoMudar={setSenha}
          autoComplete="new-password"
          required
        />
        {info && <p className="auth__info" role="status">{info}</p>}
        {erro && <p className="auth__erro" role="alert">{erro}</p>}
        <button type="submit" className="auth__botao" disabled={ocupado}>{ocupado ? 'Salvando…' : 'Salvar nova senha'}</button>
      </form>
      <p className="auth__rodape">
        <button type="button" className="auth__link" onClick={() => pedirCodigo()} disabled={espera > 0 || ocupado}>
          {espera > 0 ? `Reenviar código (${espera}s)` : 'Reenviar código'}
        </button>
      </p>
    </PaginaAuth>
  );
}