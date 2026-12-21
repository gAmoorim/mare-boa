import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api/cliente.js';
import { ESPORTES, NIVEIS } from '../../utils/veredito.js';
import { useAuth } from '../../contexto/AuthContext.jsx';
import FormAlerta from './FormAlerta.jsx';

const LIMITE = 10;

export default function Alertas({ token, prefill, aoLimparPrefill }) {
  const qc = useQueryClient();
  const { usuario } = useAuth();
  const chave = ['alertas', usuario?.id];
  const consulta = useQuery({ queryKey: chave, queryFn: () => api('/alertas', { token }) });

  const prefillValido = prefill && ESPORTES.some((e) => e.slug === prefill.esporte);
  const [criando, setCriando] = useState(Boolean(prefillValido));
  const [editandoId, setEditandoId] = useState(null);
  const [excluindoId, setExcluindoId] = useState(null);
  const [erroAcao, setErroAcao] = useState('');

  const atualizar = () => qc.invalidateQueries({ queryKey: chave });
  const alertas = consulta.data ?? [];
  const nomeNivel = (slug) => NIVEIS.find((n) => n.slug === slug)?.nome.toLowerCase() ?? slug;

  async function acao(fn) {
    setErroAcao('');
    try {
      await fn();
      await atualizar();
    } catch (e) {
      setErroAcao(e.message);
    }
  }

  const alternar = (a) =>
    acao(() => api(`/alertas/${a.id}/ativo`, { metodo: 'PATCH', token, corpo: { ativo: !a.ativo } }));

  const excluir = (a) =>
    acao(async () => {
      await api(`/alertas/${a.id}`, { metodo: 'DELETE', token });
      setExcluindoId(null);
    });

  async function criar(dados) {
    await api('/alertas', { metodo: 'POST', token, corpo: dados });
    setCriando(false);
    aoLimparPrefill?.();
    await atualizar();
  }

  async function editar(id, dados) {
    await api(`/alertas/${id}`, { metodo: 'PUT', token, corpo: dados });
    setEditandoId(null);
    await atualizar();
  }

  function fecharCriacao() {
    setCriando(false);
    aoLimparPrefill?.();
  }

  return (
    <div id="alertas">
      <p className="alertas__texto">
        Enviamos um email quando a melhor janela de hoje ou de amanhã chega à nota que você escolher. Cada alerta avisa
        uma vez por dia. Você tem {alertas.length} de {LIMITE} alertas.
      </p>

      {consulta.isPending && <p>Carregando seus alertas…</p>}
      {consulta.isError && (
        <div className="erro" role="alert">
          <p>{consulta.error.message}</p>
          <button type="button" className="botao" onClick={() => consulta.refetch()}>Tentar de novo</button>
        </div>
      )}
      {erroAcao && <p className="auth__erro" role="alert">{erroAcao}</p>}

      {consulta.data && alertas.length === 0 && !criando && (
        <p className="alertas__vazio">Você ainda não tem alertas. Crie um para ser avisado quando as condições ficarem boas.</p>
      )}

      {alertas.length > 0 && (
        <ul className="alertas">
          {alertas.map((a) => (
            <li key={a.id} className={`alerta${a.ativo ? '' : ' alerta--pausado'}`}>
              {editandoId === a.id ? (
                <FormAlerta
                  modo="editar"
                  titulo={`${a.praia.nome} · ${a.esporte.nome}`}
                  inicial={a}
                  aoSalvar={(dados) => editar(a.id, dados)}
                  aoCancelar={() => setEditandoId(null)}
                />
              ) : (
                <>
                  <div className="alerta__linha1">
                    <span className="alerta__nome">{a.praia.nome} · {a.esporte.nome}</span>
                    <span className="estado" data-ativo={a.ativo}>{a.ativo ? 'Ativo' : 'Pausado'}</span>
                  </div>
                  <p className="alerta__meta">
                    Nível {nomeNivel(a.nivel)} · nota mínima {a.nota_minima} · das {a.hora_inicio}h às {a.hora_fim}h
                  </p>

                  {excluindoId === a.id ? (
                    <div className="alerta__acoes" role="group" aria-label="Confirmar exclusão">
                      <span className="alerta__confirma">Excluir este alerta?</span>
                      <button type="button" className="btn btn--perigo-cheio" onClick={() => excluir(a)}>Sim, excluir</button>
                      <button type="button" className="btn" onClick={() => setExcluindoId(null)}>Cancelar</button>
                    </div>
                  ) : (
                    <div className="alerta__acoes">
                      <button type="button" className="btn" onClick={() => alternar(a)}>{a.ativo ? 'Pausar' : 'Reativar'}</button>
                      <button type="button" className="btn" onClick={() => { setEditandoId(a.id); setCriando(false); }}>Editar</button>
                      <button type="button" className="btn btn--perigo" onClick={() => setExcluindoId(a.id)}>Excluir</button>
                    </div>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {criando ? (
        <div className="alerta alerta--novo">
          <FormAlerta
            modo="criar"
            titulo="Novo alerta"
            inicial={{ praia: prefillValido ? prefill.praia : '', esporte: prefillValido ? prefill.esporte : 'kitesurf' }}
            aoSalvar={criar}
            aoCancelar={fecharCriacao}
          />
        </div>
      ) : (
        <button
          type="button"
          className="btn btn--cheio"
          onClick={() => { setCriando(true); setEditandoId(null); }}
          disabled={alertas.length >= LIMITE}
        >
          Novo alerta
        </button>
      )}
    </div>
  );
}