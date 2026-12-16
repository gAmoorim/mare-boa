import { lazy, Suspense, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/cliente.js';
import { ESPORTES } from '../utils/veredito.js';
import { prepararLista, linhasDeJanela } from '../utils/referencia.js';
import { usePreferencias } from '../hooks/usePreferencias.js';
import { useMediaQuery } from '../hooks/useMediaQuery.js';
import { useTitulo } from '../hooks/useTitulo.js';
import { horaFortaleza } from '../utils/formato.js';
import SeletorEsporte from '../componentes/SeletorEsporte.jsx';
import FaixaAtualizacao from '../componentes/FaixaAtualizacao.jsx';
import CartaoPraia from '../componentes/CartaoPraia.jsx';
import '../estilos/home.css';

const MapaPraias = lazy(() => import('../componentes/MapaPraias.jsx'));

function titulo(esporteNome, quando, otimas, boas) {
  if (otimas > 0) return `${otimas} ${otimas === 1 ? 'praia ótima' : 'praias ótimas'} para ${esporteNome} ${quando}`;
  if (boas > 0) return `${boas} ${boas === 1 ? 'praia boa' : 'praias boas'} para ${esporteNome} ${quando}`;
  return `Condições fracas para ${esporteNome} ${quando}`;
}

export default function Home() {
  useTitulo(null);

  const [{ esporte, nivel }, atualizarPrefs] = usePreferencias();
  const esporteNome = ESPORTES.find((e) => e.slug === esporte)?.nome ?? esporte;

  const desktop = useMediaQuery('(min-width: 960px)');
  const [aba, setAba] = useState('lista');
  const [destaque, setDestaque] = useState(null);
  const destacarDaLista = (slug) => setDestaque(slug ? { slug, origem: 'lista' } : null);
  const destacarDoMapa = (slug) => setDestaque(slug ? { slug, origem: 'mapa' } : null);

  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['praias', esporte, nivel],
    queryFn: () => api(`/praias?esporte=${esporte}&nivel=${nivel}`),
    placeholderData: (anterior) => anterior,
  });

  const luz = data?.luz ?? true;
  const quando = luz ? 'hoje' : 'amanhã';
  const lista = data ? prepararLista(data.praias, luz) : [];
  const tarde = luz && horaFortaleza(new Date()) >= 17;
  const vereditoDoTitulo = (i) => (tarde ? i.praia.amanha.veredito : i.ref.veredito);
  const otimas = lista.filter((i) => vereditoDoTitulo(i) === 'otimo').length;
  const boas = lista.filter((i) => vereditoDoTitulo(i) === 'bom').length;
  const melhor = lista.find((i) => i.ref.nota !== null && !i.ref.bloqueada);

  const mostrarLista = desktop || aba === 'lista';
  const mostrarMapa = desktop || aba === 'mapa';

  return (
    <>
      <section className="hero">
        <div className="limite hero__interno">
          <div className="hero__texto">
            <h1>{data ? titulo(esporteNome, tarde ? 'amanhã' : quando, otimas, boas) : 'Vale a pena ir hoje?'}</h1>
            {data && <FaixaAtualizacao atualizadoEm={data.atualizado_em} desatualizado={data.desatualizado} />}
            <SeletorEsporte esporte={esporte} nivel={nivel} aoMudar={atualizarPrefs} />
          </div>

          {melhor && (
            <div className="melhor">
              <span className="melhor__nota" data-v={melhor.ref.veredito}>{melhor.ref.nota}</span>
              <div>
                <p className="melhor__rotulo">{luz ? 'Maior nota agora' : 'Melhor amanhã'}</p>
                <p className="melhor__nome">{melhor.praia.nome}</p>
                {linhasDeJanela(melhor.praia, luz).map((linha) => (
                  <p key={linha} className="melhor__linha">{linha}</p>
                ))}
                {luz && melhor.praia.vento_nos !== null && (
                  <p className="melhor__linha">Vento {Math.round(melhor.praia.vento_nos)} nós</p>
                )}
              </div>
            </div>
          )}
        </div>
        <svg className="hero__onda" viewBox="0 0 1280 28" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 14C160 0 320 0 480 14S800 28 960 14 1200 0 1280 14V28H0Z" />
        </svg>
      </section>

      {!desktop && (
        <div className="limite">
          <div className="abas" role="group" aria-label="Visualização">
            <button type="button" className="aba" aria-pressed={aba === 'lista'} onClick={() => setAba('lista')}>Lista</button>
            <button type="button" className="aba" aria-pressed={aba === 'mapa'} onClick={() => setAba('mapa')}>Mapa</button>
          </div>
        </div>
      )}

      <div className="limite home__grade">
        {mostrarLista && (
          <section aria-labelledby="titulo-lista" className={isPlaceholderData ? 'home--carregando' : undefined}>
            <h2 id="titulo-lista" className="home__subtitulo">
              {data ? `${lista.length} ${lista.length === 1 ? 'praia' : 'praias'}, da melhor para a pior` : 'Praias'}
            </h2>

            {isPending && (
              <div className="lista" aria-busy="true">
                {[0, 1, 2, 3, 4].map((i) => <div key={i} className="esqueleto" />)}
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
              <ul className="lista">
                {lista.map(({ praia, ref }) => (
                  <CartaoPraia
                    key={praia.slug}
                    praia={praia}
                    referencia={ref}
                    luz={luz}
                    destaque={melhor?.praia === praia}
                    ativo={destaque?.origem === 'mapa' && destaque.slug === praia.slug}
                    aoDestacar={destacarDaLista}
                  />
                ))}
              </ul>
            )}
          </section>
        )}

        {mostrarMapa && (
          <div className="home__mapa">
            {data && lista.length > 0 ? (
              <Suspense fallback={<div className="mapa-reserva">Carregando o mapa…</div>}>
                <MapaPraias itens={lista} ativa={destaque?.origem === 'lista' ? destaque.slug : null}
                  aoPassarMouse={destacarDoMapa} 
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