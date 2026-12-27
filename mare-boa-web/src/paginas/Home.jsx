import { lazy, Suspense, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/cliente.js';
import { prepararLista } from '../utils/referencia.js';
import { distanciaKm } from '../utils/geo.js';
import { usePreferencias } from '../hooks/usePreferencias.js';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { useLocalizacao } from '../hooks/useLocalizacao.js';
import { useTitulo } from '../hooks/useTitulo.js';
import HeroInicio from '../componentes/inicio/HeroInicio.jsx';
import LinhaPraia from '../componentes/inicio/LinhaPraia.jsx';
import Icone from '../componentes/Icones.jsx';
import '../estilos/inicio.css';

const MapaPraias = lazy(() => import('../componentes/MapaPraias.jsx'));

export default function Home() {
  useTitulo(null);
  const [{ esporte, nivel }, atualizarPrefs] = usePreferencias();
  const desktop = useMediaQuery('(min-width: 960px)');
  const [aba, setAba] = useState('lista');
  const [destaque, setDestaque] = useState(null);
  const [diaEscolhido, setDiaEscolhido] = useState('hoje');
  const [ordemEscolhida, setOrdem] = useState('nota');
  const local = useLocalizacao();

  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['praias', esporte, nivel],
    queryFn: () => api(`/praias?esporte=${esporte}&nivel=${nivel}`),
    placeholderData: (anterior) => anterior,
  });

  // À noite só existe «amanhã»
  const luz = data?.luz ?? true;
  const mostrarHoje = luz && diaEscolhido === 'hoje';

  const porNota = useMemo(() => (data ? prepararLista(data.praias, mostrarHoje) : []), [data, mostrarHoje]);
  const melhor = porNota.find((i) => i.ref.nota !== null && !i.ref.bloqueada);

  const comDistancia = useMemo(
    () => porNota.map((i) => ({
      ...i,
      km: local.ponto ? distanciaKm(local.ponto, { lat: i.praia.latitude, lon: i.praia.longitude }) : null,
    })),
    [porNota, local.ponto],
  );
  const ordem = local.ponto ? ordemEscolhida : 'nota';
  const lista = ordem === 'distancia' ? [...comDistancia].sort((a, b) => a.km - b.km) : comDistancia;

  const mostrarLista = desktop || aba === 'lista';
  const mostrarMapa = desktop || aba === 'mapa';

  return (
    <>
      <HeroInicio
        dados={data}
        esporte={esporte}
        nivel={nivel}
        aoMudarPrefs={atualizarPrefs}
        melhor={melhor}
        mostrarHoje={mostrarHoje}
        luz={luz}
        aoMudarDia={setDiaEscolhido}
      />

      {!desktop && (
        <div className="limite">
          <div className="abas-in" role="group" aria-label="Visualização">
            <button type="button" aria-pressed={aba === 'lista'} onClick={() => setAba('lista')}>Lista</button>
            <button type="button" aria-pressed={aba === 'mapa'} onClick={() => setAba('mapa')}>Mapa</button>
          </div>
        </div>
      )}

      <div className="limite in-grade">
        {mostrarLista && (
          <section className={`lista-painel${isPlaceholderData ? ' lista-painel--carregando' : ''}`} aria-labelledby="titulo-lista">
            <div className="lista-painel__topo">
              <h2 id="titulo-lista">Spots em destaque</h2>
              {local.ponto && (
                <div className="ordem" role="group" aria-label="Ordenar por">
                  <button type="button" aria-pressed={ordem === 'nota'} onClick={() => setOrdem('nota')}>Melhor nota</button>
                  <button type="button" aria-pressed={ordem === 'distancia'} onClick={() => setOrdem('distancia')}>Mais perto</button>
                </div>
              )}
            </div>

            <div className="localizacao">
              {!local.ponto && (
                <button type="button" className="btn-gps" onClick={local.pedir} disabled={local.status === 'buscando'}>
                  <Icone nome="gps" tamanho={18} />
                  {local.status === 'buscando' ? 'Buscando sua posição…' : 'Ver distância até mim'}
                </button>
              )}
              {local.ponto && (
                <p className="localizacao__nota">
                  Distância em linha reta. Sua posição fica só neste navegador.{' '}
                  <button type="button" className="link-btn" onClick={local.limpar}>Parar de usar</button>
                </p>
              )}
              {local.status === 'negada' && (
                <p className="localizacao__erro" role="alert">
                  Não foi possível usar a sua localização: o acesso foi negado. Permita nas configurações do navegador e tente de novo.
                </p>
              )}
              {local.status === 'indisponivel' && (
                <p className="localizacao__erro" role="alert">Não conseguimos descobrir a sua posição agora. Tente de novo.</p>
              )}
            </div>

            {isPending && (
              <div aria-busy="true">
                {[0, 1, 2, 3, 4].map((i) => <div key={i} className="esqueleto-in" />)}
              </div>
            )}

            {isError && !data && (
              <div className="erro" role="alert">
                <p>{error.message}</p>
                <button type="button" className="botao" onClick={() => refetch()}>Tentar de novo</button>
              </div>
            )}

            {data && lista.length === 0 && <p>Nenhuma praia cadastrada para este esporte ainda.</p>}

            {lista.length > 0 && (
              <ul className="lista-in">
                {lista.map((item) => (
                  <LinhaPraia
                    key={item.praia.slug}
                    item={item}
                    mostrarHoje={mostrarHoje}
                    km={item.km}
                    ativo={destaque?.origem === 'mapa' && destaque.slug === item.praia.slug}
                    aoDestacar={(slug) => setDestaque(slug ? { slug, origem: 'lista' } : null)}
                  />
                ))}
              </ul>
            )}
          </section>
        )}

        {mostrarMapa && (
          <div className="in-mapa">
            {data && lista.length > 0 ? (
              <Suspense fallback={<div className="mapa-reserva">Carregando o mapa…</div>}>
                <MapaPraias
                  itens={lista}
                  ativa={destaque?.origem === 'lista' ? destaque.slug : null}
                  aoPassarMouse={(slug) => setDestaque(slug ? { slug, origem: 'mapa' } : null)}
                  usuario={local.ponto}
                  aoLocalizar={local.pedir}
                  buscando={local.status === 'buscando'}
                />
              </Suspense>
            ) : (
              <div className="mapa-reserva">{isPending ? 'Carregando o mapa…' : 'Mapa indisponível sem dados.'}</div>
            )}
          </div>
        )}
      </div>
    </>
  );
}