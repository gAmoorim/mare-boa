import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/cliente.js';
import { usePreferencias } from '../hooks/usePreferencias.js';
import { prepararLista } from '../utils/referencia.js';
import { horaFortaleza } from '../utils/formato.js';
import { proximosDias, isoDoHorario, descreverHorario } from '../utils/quando.js';
import { useTitulo } from '../hooks/useTitulo.js';
import SeletorEsporte from '../componentes/SeletorEsporte.jsx';
import FaixaAtualizacao from '../componentes/FaixaAtualizacao.jsx';
import TabelaComparacao from '../componentes/TabelaComparacao.jsx';
import '../estilos/home.css';
import '../estilos/comparar.css';

const HORAS = Array.from({ length: 13 }, (_, i) => i + 5); // 5h até 17h
const MAXIMO = 4;
const ehDiurno = () => {
  const h = horaFortaleza(new Date());
  return h >= 5 && h < 18;
};

export default function Comparar() {
  useTitulo('Comparar praias');
  const [{ esporte, nivel }, atualizarPrefs] = usePreferencias();
  const [selecao, setSelecao] = useState(null);
  const [dia, setDia] = useState(() => (ehDiurno() ? 0 : 1));
  const [hora, setHora] = useState(() => (ehDiurno() ? 'agora' : 12));
  const dias = proximosDias();

  const lista = useQuery({
    queryKey: ['praias', esporte, nivel],
    queryFn: () => api(`/praias?esporte=${esporte}&nivel=${nivel}`),
    placeholderData: (anterior) => anterior,
  });

  const luz = lista.data?.luz ?? true;
  const ordenadas = lista.data ? prepararLista(lista.data.praias, luz) : [];
  const slugs = ordenadas.map(({ praia }) => praia.slug);
  const padrao = slugs.slice(0, 3);
  const escolhidas = selecao === null ? padrao : selecao.filter((s) => slugs.includes(s));

  const quandoIso = dia === 0 && hora === 'agora' ? null : isoDoHorario(dia, hora === 'agora' ? 12 : hora);

  const comp = useQuery({
    queryKey: ['comparar', escolhidas.join(','), esporte, nivel, quandoIso],
    queryFn: () => {
      const params = new URLSearchParams({ praias: escolhidas.join(','), esporte, nivel });
      if (quandoIso) params.set('data_hora', quandoIso);
      return api(`/comparar?${params}`);
    },
    enabled: escolhidas.length >= 2,
    placeholderData: (anterior) => anterior,
  });

  const mudar = (mudanca) => {
    if (mudanca.esporte) setSelecao(null); // nem toda praia tem todos os esportes
    atualizarPrefs(mudanca);
  };

  const alternar = (slug) => {
    setSelecao(escolhidas.includes(slug) ? escolhidas.filter((s) => s !== slug) : [...escolhidas, slug]);
  };

  const mudarDia = (valor) => {
    const novo = Number(valor);
    setDia(novo);
    if (novo !== 0 && hora === 'agora') setHora(12);
  };

  const resultado = escolhidas.length >= 2 ? comp.data : null;
  const melhorPraia = resultado?.praias.find((p) => p.slug === resultado.melhor);

  return (
    <>
      <section className="hero">
        <div className="limite hero__interno">
          <div className="hero__texto">
            <h1>Comparar praias</h1>
            <p className="hero__sub">Veja lado a lado qual está melhor no mesmo horário</p>
            {lista.data && <FaixaAtualizacao atualizadoEm={lista.data.atualizado_em} desatualizado={lista.data.desatualizado} />}
            <SeletorEsporte esporte={esporte} nivel={nivel} aoMudar={mudar} />
          </div>
        </div>
        <svg className="hero__onda" viewBox="0 0 1280 28" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 14C160 0 320 0 480 14S800 28 960 14 1200 0 1280 14V28H0Z" />
        </svg>
      </section>

      <div className="limite comparar">
        {lista.isError && !lista.data && (
          <div className="erro" role="alert">
            <p>{lista.error.message}</p>
            <button type="button" className="botao" onClick={() => lista.refetch()}>Tentar de novo</button>
          </div>
        )}

        {lista.isPending && <div className="esqueleto" style={{ height: 120 }} />}

        {lista.data && (
          <>
            <fieldset className="escolha">
              <legend>Praias (de 2 a {MAXIMO})</legend>
              <div className="escolha__grade">
                {ordenadas.map(({ praia }) => {
                  const marcada = escolhidas.includes(praia.slug);
                  return (
                    <label key={praia.slug} className={`escolha__item${marcada ? ' escolha__item--on' : ''}`}>
                      <input
                        type="checkbox"
                        checked={marcada}
                        disabled={!marcada && escolhidas.length >= MAXIMO}
                        onChange={() => alternar(praia.slug)}
                      />
                      {praia.nome}
                    </label>
                  );
                })}
              </div>
              {escolhidas.length < 2 && (
                <p className="escolha__aviso" role="status">Escolha pelo menos 2 praias para comparar.</p>
              )}
            </fieldset>

            <div className="quando">
              <label>
                Dia
                <select value={dia} onChange={(ev) => mudarDia(ev.target.value)}>
                  {dias.map((d) => <option key={d.indice} value={d.indice}>{d.rotulo}</option>)}
                </select>
              </label>
              <label>
                Hora
                <select
                  value={hora}
                  onChange={(ev) => setHora(ev.target.value === 'agora' ? 'agora' : Number(ev.target.value))}
                >
                  {dia === 0 && <option value="agora">Agora</option>}
                  {HORAS.map((h) => <option key={h} value={h}>{h}h</option>)}
                </select>
              </label>
            </div>
          </>
        )}

        {comp.isError && escolhidas.length >= 2 && !comp.data && (
          <div className="erro" role="alert">
            <p>{comp.error.message}</p>
            <button type="button" className="botao" onClick={() => comp.refetch()}>Tentar de novo</button>
          </div>
        )}

        {resultado && (
          <section aria-live="polite" className={comp.isPlaceholderData ? 'home--carregando' : undefined}>
            <p className="resultado__resumo">
              {melhorPraia
                ? `Melhor opção para ${descreverHorario(resultado.data_hora)}: ${melhorPraia.nome} (nota ${melhorPraia.nota}).`
                : 'Nenhuma das praias escolhidas está liberada nesse horário.'}
            </p>
            <TabelaComparacao praias={resultado.praias} melhor={resultado.melhor} />
          </section>
        )}
      </div>
    </>
  );
}