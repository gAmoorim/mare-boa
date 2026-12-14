import { useEffect, useState } from 'react';
import { api } from '../../api/cliente.js';
import Campo from '../Campo.jsx';

// Quem tem senha confirma com ela. Contas só com Google confirmam com um código enviado por email.
export default function ConfirmarIdentidade({ temSenha, email, senha, aoSenha, codigo, aoCodigo, rotuloSenha = 'Senha atual' }) {
  const [espera, setEspera] = useState(0);
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (espera <= 0) return undefined;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  if (temSenha) {
    return (
      <Campo rotulo={rotuloSenha} tipo="password" valor={senha} aoMudar={aoSenha} autoComplete="current-password" required />
    );
  }

  async function pedirCodigo() {
    setErro('');
    setAviso('');
    try {
      await api('/auth/reenviar-codigo', { metodo: 'POST', corpo: { email, finalidade: 'login_google' } });
      setAviso(`Se tudo deu certo, enviamos um código para ${email}. Olhe também o spam.`);
      setEspera(60);
    } catch (e) {
      setErro(e.message);
    }
  }

  return (
    <div className="identidade">
      <p>
        Para confirmar que é você, enviaremos um código de 6 números para <strong>{email}</strong>.
      </p>
      <button type="button" className="btn" onClick={pedirCodigo} disabled={espera > 0}>
        {espera > 0 ? `Reenviar código (${espera}s)` : 'Enviar código por email'}
      </button>
      {aviso && <p className="auth__info" role="status">{aviso}</p>}
      {erro && <p className="auth__erro" role="alert">{erro}</p>}
      <Campo
        rotulo="Código"
        className="auth__codigo"
        valor={codigo}
        aoMudar={(v) => aoCodigo(v.replace(/\D/g, '').slice(0, 6))}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
      />
    </div>
  );
}