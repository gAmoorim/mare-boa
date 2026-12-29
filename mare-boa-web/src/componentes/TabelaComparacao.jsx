import { Link } from 'react-router-dom';
import SeloVeredito from './SeloVeredito.jsx';
import FotoPraia from './inicio/FotoPraia.jsx';
import { DIRECOES } from '../utils/direcao.js';
import { ROTULOS_SEGURANCA } from '../utils/seguranca.js';
import { num } from '../utils/serieHoras.js';

const vazio = (v) => v === null || v === undefined;

const LINHAS = [
  {
    id: 'nota',
    rotulo: 'Nota',
    celula: (p) => (
      <div className="cp-nota">
        <span className="nota-q" data-v={p.veredito ?? 'sem_dados'}>{p.nota ?? '—'}</span>
        <SeloVeredito veredito={p.veredito} />
      </div>
    ),
  },
  { id: 'vento', rotulo: 'Vento', celula: (p) => (vazio(p.vento_nos) ? '—' : `${Math.round(p.vento_nos)} nós`) },
  { id: 'rajada', rotulo: 'Rajada', celula: (p) => (vazio(p.rajada_nos) ? '—' : `${Math.round(p.rajada_nos)} nós`) },
  { id: 'direcao', rotulo: 'Direção do vento', celula: (p) => DIRECOES[p.direcao_relativa]?.rotulo ?? '—' },
  {
    id: 'ondas',
    rotulo: 'Ondas',
    celula: (p) =>
      vazio(p.onda_altura_m)
        ? '—'
        : `${num(p.onda_altura_m, 1)} m${vazio(p.onda_periodo_s) ? '' : `, ${num(p.onda_periodo_s, 0)} s`}`,
  },
  {
    id: 'chuva',
    rotulo: 'Chuva',
    celula: (p) =>
      vazio(p.chuva_mm)
        ? '—'
        : `${num(p.chuva_mm, 1)} mm${vazio(p.probabilidade_chuva) ? '' : `, ${Math.round(p.probabilidade_chuva)}%`}`,
  },
  {
    id: 'seguranca',
    rotulo: 'Segurança',
    celula: (p) =>
      p.bloqueada ? (
        <span className="cp-alerta">
          Bloqueada: {p.alertas_seguranca.map((a) => ROTULOS_SEGURANCA[a] ?? a).join(', ')}
        </span>
      ) : (
        'Sem alertas'
      ),
  },
];

export default function TabelaComparacao({ praias, melhor }) {
  return (
    <div className="cp-rolagem" tabIndex={0} role="region" aria-label="Comparação das praias. Role para os lados para ver todas">
      <table className="cp-tabela">
        <caption className="so-leitor">Comparação das praias escolhidas no mesmo horário</caption>
        <thead>
          <tr>
            <th scope="col"><span className="so-leitor">Critério</span></th>
            {praias.map((p) => (
              <th key={p.slug} scope="col" className={p.slug === melhor ? 'cp-melhor' : undefined}>
                <span className="cp-foto"><FotoPraia slug={p.slug} /></span>
                <Link to={`/praia/${p.slug}`}>{p.nome}</Link>
                {p.slug === melhor && <span className="cp-selo">Melhor escolha</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {LINHAS.map((linha) => (
            <tr key={linha.id}>
              <th scope="row">{linha.rotulo}</th>
              {praias.map((p) => (
                <td key={p.slug} className={p.slug === melhor ? 'cp-melhor' : undefined}>
                  {linha.celula(p)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}