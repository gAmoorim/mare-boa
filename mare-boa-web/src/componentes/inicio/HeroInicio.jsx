import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/cliente.js';
import { VEREDITOS } from '../../utils/veredito.js';
import { linhasDeJanela } from '../../utils/referencia.js';
import { faixaJanela, horaFortaleza } from '../../utils/formato.js';
import { isoDoHorario } from '../../utils/quando.js';
import { num } from '../../utils/serieHoras.js';
import SeletorEsporte from '../SeletorEsporte.jsx';
import FaixaAtualizacao from '../FaixaAtualizacao.jsx';
import Icone from '../Icones.jsx';
import { OndasHero, KiteHero } from './ArteHero.jsx';

const NOME_NA_FRASE = { kitesurf: 'kitesurf', surf: 'surf', sup: 'SUP' };
const DIRECAO = {
  onshore: 'Vento vindo do mar',
  'side-onshore': 'Vento de lado, vindo do mar',
  'side-shore': 'Vento paralelo à praia',
  'side-offshore': 'Vento de lado, vindo da terra',
  offshore: 'Vento vindo da terra',
};

// Hora usada nos dados do topo: a atual (hoje) ou o começo da janela (amanhã)
function horaDoTopo(horas, mostrarHoje, janela) {
  if (!horas?.length) return null;
  const alvo = mostrarHoje
    ? Math.floor(Date.now() / 3600000) * 3600000
    : new Date(janela ? janela.inicio : isoDoHorario(1, 12)).getTime();
  return horas.find((h) => new Date(h.data_hora).getTime() === alvo) ?? null;
}

const vazio = (v) => v === null || v === undefined;

export default function HeroInicio({
  dados, esporte, nivel, aoMudarPrefs, melhor, mostrarHoje, luz, aoMudarDia,
}) {
  const nomeFrase = NOME_NA_FRASE[esporte] ?? esporte;
  const quando = mostrarHoje ? 'Hoje' : 'Amanhã';
  const slug = melhor?.praia.slug;

  const previsao = useQuery({
    queryKey: ['previsao', slug, esporte, nivel],
    queryFn: () => api(`/praias/${slug}/previsao?esporte=${esporte}&nivel=${nivel}`),
    enabled: Boolean(slug),
  });
  const hora = horaDoTopo(previsao.data?.horas, mostrarHoje, melhor?.ref.janela);

  let titulo = 'Vale a pena ir hoje?';
  let sub = '';
  if (dados && melhor) {
    titulo = (
      <>
        {quando}, o melhor para {nomeFrase} é <span className="realce">{melhor.praia.nome}.</span>
      </>
    );
    const partes = [
      melhor.ref.janela
        ? `Melhor janela das ${faixaJanela(melhor.ref.janela)}.`
        : `${linhasDeJanela(melhor.praia, mostrarHoje)[0]}.`,
    ];
    if (mostrarHoje && melhor.praia.direcao_relativa) partes.unshift(`${DIRECAO[melhor.praia.direcao_relativa]}.`);
    sub = partes.join(' ');
  } else if (dados) {
    titulo = `Sem boas opções para ${nomeFrase} ${quando.toLowerCase()}.`;
    sub = 'Veja o motivo em cada praia da lista.';
  }

  const dadosDoDia = [
    { icone: 'vento', rotulo: 'Vento', valor: hora && !vazio(hora.vento_nos) ? `${Math.round(hora.vento_nos)} nós${vazio(hora.rajada_nos) ? '' : `, rajada ${Math.round(hora.rajada_nos)}`}` : null },
    { icone: 'onda', rotulo: 'Ondas', valor: hora && !vazio(hora.onda.altura_m) ? `${num(hora.onda.altura_m, 1)} m${vazio(hora.onda.periodo_s) ? '' : `, ${Math.round(hora.onda.periodo_s)} s`}` : null },
    { icone: 'chuva', rotulo: 'Chuva', valor: hora && !vazio(hora.probabilidade_chuva) ? `${Math.round(hora.probabilidade_chuva)}%` : null },
    { icone: 'sol', rotulo: 'UV', valor: hora && !vazio(hora.indice_uv) ? num(hora.indice_uv, 0) : null },
  ];
  const quandoDados = hora ? (mostrarHoje ? 'agora' : `amanhã às ${horaFortaleza(hora.data_hora)}h`) : '';

  return (
    <section className="hero-in" aria-labelledby="titulo-hero">
      <OndasHero />
      <div className="limite hero-in__grade">
        <div className="hero-in__texto">
          {melhor && (
            <p className="hero-in__local"><Icone nome="pin" tamanho={20} />{melhor.praia.nome}, CE</p>
          )}
          <h1 id="titulo-hero">{titulo}</h1>
          {sub && <p className="hero-in__sub">{sub}</p>}
          {dados && <FaixaAtualizacao atualizadoEm={dados.atualizado_em} desatualizado={dados.desatualizado} />}
          <SeletorEsporte esporte={esporte} nivel={nivel} aoMudar={aoMudarPrefs} />
          {melhor && (
            <>
              <ul className="hero-dados" aria-label={`Condições de ${quando.toLowerCase()} em ${melhor.praia.nome}`}>
                {dadosDoDia.map((c) => (
                  <li key={c.rotulo} className="hero-dado">
                    <Icone nome={c.icone} tamanho={24} />
                    <span><small>{c.rotulo}</small><b>{c.valor ?? (previsao.isPending ? '…' : 'sem dado')}</b></span>
                  </li>
                ))}
              </ul>
              {quandoDados && <p className="hero-in__nota-dados">Dados de {quandoDados}.</p>}
            </>
          )}
        </div>

        <div className="hero-in__arte"><KiteHero /></div>

        <div className="hero-in__nota">
          <div className="hero-dias" role="group" aria-label="Dia">
            <button type="button" aria-pressed={mostrarHoje} disabled={!luz} onClick={() => aoMudarDia('hoje')}
              title={luz ? undefined : 'Já passou do horário de luz de hoje'}>Hoje</button>
            <button type="button" aria-pressed={!mostrarHoje} onClick={() => aoMudarDia('amanha')}>Amanhã</button>
            {melhor
              ? <Link to={`/praia/${melhor.praia.slug}`}>Semana</Link>
              : <button type="button" disabled>Semana</button>}
          </div>
          {melhor && (
            <>
              <p className="nota-gigante" aria-label={`Nota ${melhor.ref.nota} de 100`}>
                <span>{melhor.ref.nota}</span><small>/100</small>
              </p>
              <span className="selo-hero" data-v={melhor.ref.veredito}>
                {VEREDITOS[melhor.ref.veredito]?.rotulo} para {nomeFrase}
              </span>
            </>
          )}
        </div>
      </div>
    </section>
  );
}