import { useQuery } from '@tanstack/react-query';
import { api } from '../api/cliente.js';
import { ESPORTES } from '../utils/veredito.js';
import { faixaJanela } from '../utils/formato.js';
import { prepararLista } from '../utils/referencia.js';
import { usePreferencias } from '../hooks/usePreferencias.js';
import SeletorEsporte from '../componentes/SeletorEsporte.jsx';
import FaixaAtualizacao from '../componentes/FaixaAtualizacao.jsx';
import CartaoPraia from '../componentes/CartaoPraia.jsx';
import '../estilos/home.css';

function titulo(esporteNome, quando, otimas, boas) {
  if (otimas > 0) return `${otimas} ${otimas === 1 ? 'praia ótima' : 'praias ótimas'} para ${esporteNome} ${quando}`;
  if (boas > 0) return `${boas} ${boas === 1 ? 'praia boa' : 'praias boas'} para ${esporteNome} ${quando}`;
  return `Condições fracas para ${esporteNome} ${quando}`;
}

export default function Home() {
  const [{ esporte, nivel }, atualizarPrefs] = usePreferencias();
  const esporteNome = ESPORTES.find((e) => e.slug === esporte)?.nome ?? esporte;

  const { data, isPending, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['praias', esporte, nivel],
    queryFn: () => api(`/praias?esporte=${esporte}&nivel=${nivel}`),
    placeholderData: (anterior) => anterior,
  });

  const luz = data?.luz ?? true;
  const quando = luz ? 'hoje' : 'amanhã';
  const lista = data ? prepararLista(data.praias, luz) : [];
  const otimas = lista.filter((i) => i.ref.veredito === 'otimo').length;
  const boas = lista.filter((i) => i.ref.veredito === 'bom').length;
  const melhor = lista.find((i) => i.ref.nota !== null && !i.ref.bloqueada);

  return (
    <>
      <section className="hero">
        <div className="limite hero__interno">
          <div className="hero__texto">
            <h1>{data ? titulo(esporteNome, quando, otimas, boas) : 'Vale a pena ir hoje?'}</h1>
            {data && <FaixaAtualizacao atualizadoEm={data.atualizado_em} desatualizado={data.desatualizado} />}
            <SeletorEsporte esporte={esporte} nivel={nivel} aoMudar={atualizarPrefs} />
          </div>

          {melhor && (
            <div className="melhor">
              <span className="melhor__nota" data-v={melhor.ref.veredito}>{melhor.ref.nota}</span>
              <div>
                <p className="melhor__rotulo">{luz ? 'Melhor agora' : 'Melhor amanhã'}</p>
                <p className="melhor__nome">{melhor.praia.nome}</p>
                <p className="melhor__linha">
                  {melhor.ref.janela ? `Janela: ${faixaJanela(melhor.ref.janela)}` : `Sem janela boa ${quando}`}
                  {luz && melhor.praia.vento_nos !== null ? ` · vento ${Math.round(melhor.praia.vento_nos)} nós` : ''}
                </p>
              </div>
            </div>
          )}
        </div>
        <svg className="hero__onda" viewBox="0 0 1280 28" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 14C160 0 320 0 480 14S800 28 960 14 1200 0 1280 14V28H0Z" />
        </svg>
      </section>

      <div className="limite home__grade">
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
              {lista.map(({ praia, ref }, i) => (
                <CartaoPraia key={praia.slug} praia={praia} referencia={ref} luz={luz} destaque={i === 0 && melhor?.praia === praia} />
              ))}
            </ul>
          )}
        </section>

        {/* Reserva do mapa: a Etapa 3 troca este bloco pelo mapa de verdade */}
        <aside className="mapa-reserva">O mapa chega na próxima etapa.</aside>
      </div>
    </>
  );
}