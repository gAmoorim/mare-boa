import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/cliente.js';
import { useAuth } from '../../contexto/AuthContext.jsx';
import Campo from '../Campo.jsx';
import ConfirmarIdentidade from './ConfirmarIdentidade.jsx';
import { senhaOk, MSG_SENHA } from '../../utils/validacao.js';

function FormSenha({ eu, token }) {
  const { usuario, entrar } = useAuth();
  const qc = useQueryClient();
  const [atual, setAtual] = useState('');
  const [codigo, setCodigo] = useState('');
  const [nova, setNova] = useState('');
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function enviar(ev) {
    ev.preventDefault();
    setErro('');
    setOk('');
    if (!senhaOk(nova)) return setErro(MSG_SENHA);
    if (eu.tem_senha && !atual) return setErro('Informe a senha atual');
    if (!eu.tem_senha && !/^\d{6}$/.test(codigo)) return setErro('Digite o código de 6 números enviado por email');

    setOcupado(true);
    try {
      const r = await api('/usuarios/me/senha', {
        metodo: 'PUT',
        token,
        corpo: eu.tem_senha ? { senha_atual: atual, nova_senha: nova } : { codigo, nova_senha: nova },
      });
      // O token novo troca a chave da consulta, e os dados da conta são buscados de novo sozinhos com ele
      if (r?.token) entrar(r.token, usuario);
      qc.setQueryData(['eu', usuario.id], (antigo) => (antigo ? { ...antigo, tem_senha: true } : antigo));
      setOk(eu.tem_senha ? 'Senha alterada.' : 'Senha definida. Agora você também pode entrar com email e senha.');
      setAtual('');
      setNova('');
      setCodigo('');
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate>
      <h3>{eu.tem_senha ? 'Alterar senha' : 'Definir uma senha'}</h3>
      {!eu.tem_senha && (
        <p className="alertas__texto">
          Sua conta entra só com o Google. Com uma senha, você também poderá entrar com email e senha.
        </p>
      )}
      <ConfirmarIdentidade
        temSenha={eu.tem_senha}
        email={eu.email}
        senha={atual}
        aoSenha={setAtual}
        codigo={codigo}
        aoCodigo={setCodigo}
      />
      <Campo
        rotulo="Nova senha"
        tipo="password"
        valor={nova}
        aoMudar={setNova}
        autoComplete="new-password"
        ajuda="De 8 a 72 caracteres."
        required
      />
      {erro && <p className="auth__erro" role="alert">{erro}</p>}
      {ok && <p className="auth__info" role="status">{ok}</p>}
      <div>
        <button type="submit" className="btn btn--cheio" disabled={ocupado}>
          {ocupado ? 'Salvando…' : eu.tem_senha ? 'Alterar senha' : 'Definir senha'}
        </button>
      </div>
    </form>
  );
}

function ExcluirConta({ eu, token }) {
  const { sair } = useAuth();
  const navegar = useNavigate();
  const qc = useQueryClient();
  const [aberto, setAberto] = useState(false);
  const [senha, setSenha] = useState('');
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function excluir(ev) {
    ev.preventDefault();
    setErro('');
    if (eu.tem_senha && !senha) return setErro('Informe sua senha para confirmar');
    if (!eu.tem_senha && !/^\d{6}$/.test(codigo)) return setErro('Digite o código de 6 números enviado por email');

    setOcupado(true);
    try {
      await api('/usuarios/me', { metodo: 'DELETE', token, corpo: eu.tem_senha ? { senha } : { codigo } });
      qc.clear();
      sair();
      navegar('/', { replace: true });
    } catch (e) {
      setErro(e.message);
      setOcupado(false);
    }
  }

  if (!aberto) {
    return (
      <div>
        <h3>Excluir conta</h3>
        <p className="alertas__texto">Apaga a sua conta e todos os seus alertas. Não dá para desfazer.</p>
        <button type="button" className="btn btn--perigo" onClick={() => setAberto(true)}>Excluir minha conta</button>
      </div>
    );
  }

  return (
    <form onSubmit={excluir} noValidate>
      <h3>Excluir conta</h3>
      <p className="alertas__texto"><strong>Esta ação é definitiva.</strong> Sua conta e todos os seus alertas serão apagados.</p>
      <ConfirmarIdentidade
        temSenha={eu.tem_senha}
        email={eu.email}
        senha={senha}
        aoSenha={setSenha}
        codigo={codigo}
        aoCodigo={setCodigo}
        rotuloSenha="Sua senha"
      />
      {erro && <p className="auth__erro" role="alert">{erro}</p>}
      <div className="acoes">
        <button type="submit" className="btn btn--perigo-cheio" disabled={ocupado}>
          {ocupado ? 'Excluindo…' : 'Excluir definitivamente'}
        </button>
        <button type="button" className="btn" onClick={() => setAberto(false)} disabled={ocupado}>Cancelar</button>
      </div>
    </form>
  );
}

export default function Seguranca({ eu, token }) {
  return (
    <>
      <div className="bloco"><FormSenha eu={eu} token={token} /></div>
      <div className="bloco"><ExcluirConta eu={eu} token={token} /></div>
    </>
  );
}