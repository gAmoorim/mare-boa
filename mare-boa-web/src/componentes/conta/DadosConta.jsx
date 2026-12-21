import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/cliente.js';
import { useAuth } from '../../contexto/AuthContext.jsx';
import Campo from '../Campo.jsx';

export default function DadosConta({ eu, token }) {
  const { usuario, atualizarUsuario } = useAuth();
  const qc = useQueryClient();
  const [nome, setNome] = useState(eu.nome);
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function salvar(ev) {
    ev.preventDefault();
    setErro('');
    setOk('');
    if (!nome.trim() || nome.trim().length > 100) return setErro('Informe um nome de até 100 caracteres');

    setOcupado(true);
    try {
      const r = await api('/usuarios/me', { metodo: 'PUT', token, corpo: { nome: nome.trim() } });
      atualizarUsuario({ nome: r.usuario.nome });
      qc.invalidateQueries({ queryKey: ['eu', usuario.id] });
      setOk('Nome atualizado.');
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  const formas = [eu.tem_senha && 'email e senha', eu.tem_google && 'Google'].filter(Boolean).join(' e ');

  return (
    <div className="bloco">
      <form onSubmit={salvar} noValidate>
        <Campo rotulo="Nome" valor={nome} aoMudar={setNome} autoComplete="name" maxLength={100} required />
        {erro && <p className="auth__erro" role="alert">{erro}</p>}
        {ok && <p className="auth__info" role="status">{ok}</p>}
        <div>
          <button type="submit" className="btn btn--cheio" disabled={ocupado || nome.trim() === eu.nome}>
            {ocupado ? 'Salvando…' : 'Salvar nome'}
          </button>
        </div>
      </form>
      <dl className="dados">
        <div><dt>Email</dt><dd>{eu.email}</dd></div>
        <div><dt>Formas de entrar</dt><dd>{formas || '—'}</dd></div>
      </dl>
    </div>
  );
}