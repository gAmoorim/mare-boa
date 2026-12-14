import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/cliente.js';
import { useAuth } from '../contexto/AuthContext.jsx';
import DadosConta from '../componentes/conta/DadosConta.jsx';
import Alertas from '../componentes/conta/Alertas.jsx';
import Seguranca from '../componentes/conta/Seguranca.jsx';
import '../estilos/auth.css';
import '../estilos/conta.css';

export default function Conta() {
  const { token, sair } = useAuth();
  const navegar = useNavigate();
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const titulo = useRef(null);

  const praia = params.get('praia');
  const esporte = params.get('esporte');
  const prefill = praia && esporte ? { praia, esporte } : null;

  const eu = useQuery({ queryKey: ['eu', token], queryFn: () => api('/usuarios/me', { token }) });

  useEffect(() => {
    document.title = 'Minha conta · Maré Boa';
    titulo.current?.focus();
  }, []);

  useEffect(() => {
    if (eu.error?.status === 401) sair();
  }, [eu.error, sair]);

  // Com ?praia=...&esporte=..., rola até a seção de alertas
  useEffect(() => {
    if (prefill && eu.data) document.getElementById('t-alertas')?.scrollIntoView({ block: 'start' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Boolean(eu.data)]);

  function aoSair() {
    qc.clear();
    sair();
    navegar('/', { replace: true });
  }

  return (
    <div className="limite conta">
      <div className="conta__topo">
        <h1 ref={titulo} tabIndex={-1}>Minha conta</h1>
        <button type="button" className="btn" onClick={aoSair}>Sair</button>
      </div>

      {eu.isPending && <p>Carregando…</p>}

      {eu.isError && eu.error.status !== 401 && (
        <div className="erro" role="alert">
          <p>{eu.error.message}</p>
          <button type="button" className="botao" onClick={() => eu.refetch()}>Tentar de novo</button>
        </div>
      )}

      {eu.data && (
        <>
          <section className="secao" aria-labelledby="t-dados">
            <h2 id="t-dados">Seus dados</h2>
            <DadosConta eu={eu.data} token={token} />
          </section>

          <section className="secao" aria-labelledby="t-alertas">
            <h2 id="t-alertas">Alertas de boas condições</h2>
            <Alertas token={token} prefill={prefill} aoLimparPrefill={() => setParams({}, { replace: true })} />
          </section>

          <section className="secao" aria-labelledby="t-seguranca">
            <h2 id="t-seguranca">Segurança</h2>
            <Seguranca eu={eu.data} token={token} />
          </section>
        </>
      )}
    </div>
  );
}