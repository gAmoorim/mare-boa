import Icone from './Icones.jsx';
import { num } from '../utils/serieHoras.js';

const vazio = (v) => v === null || v === undefined;

export default function DadosDoDia({ hora, carregando, legenda, rotuloLista }) {
  const itens = [
    {
      icone: 'vento', rotulo: 'Vento',
      valor: hora && !vazio(hora.vento_nos)
        ? `${Math.round(hora.vento_nos)} nós${vazio(hora.rajada_nos) ? '' : `, rajada ${Math.round(hora.rajada_nos)}`}`
        : null,
    },
    {
      icone: 'onda', rotulo: 'Ondas',
      valor: hora && !vazio(hora.onda.altura_m)
        ? `${num(hora.onda.altura_m, 1)} m${vazio(hora.onda.periodo_s) ? '' : `, ${Math.round(hora.onda.periodo_s)} s`}`
        : null,
    },
    { icone: 'chuva', rotulo: 'Chuva', valor: hora && !vazio(hora.probabilidade_chuva) ? `${Math.round(hora.probabilidade_chuva)}%` : null },
    { icone: 'sol', rotulo: 'UV', valor: hora && !vazio(hora.indice_uv) ? num(hora.indice_uv, 0) : null },
  ];

  return (
    <>
      <ul className="hero-dados" aria-label={rotuloLista}>
        {itens.map((c) => (
          <li key={c.rotulo} className="hero-dado">
            <Icone nome={c.icone} tamanho={24} />
            <span><small>{c.rotulo}</small><b>{c.valor ?? (carregando ? '…' : 'sem dado')}</b></span>
          </li>
        ))}
      </ul>
      {legenda && <p className="hero-in__nota-dados">Dados de {legenda}.</p>}
    </>
  );
}