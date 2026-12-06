import { Link } from 'react-router-dom';
import SeloVeredito from './SeloVeredito.jsx';
import { faixaJanela } from '../utils/formato.js';

export default function CartaoPraia({ praia, referencia, luz, destaque = false }) {
  const { nota, veredito, janela, quando } = referencia;

  const vento = luz && praia.vento_nos !== null
    ? `Vento ${Math.round(praia.vento_nos)} nós${praia.direcao_relativa ? ` · ${praia.direcao_relativa}` : ''}`
    : null;
  const textoJanela = janela
    ? `Melhor janela ${quando}: ${faixaJanela(janela)}`
    : `Sem janela boa ${quando}`;

  return (
    <li>
      <Link to={`/praia/${praia.slug}`} className={`cartao${destaque ? ' cartao--destaque' : ''}`}>
        <span className="nota" data-v={veredito ?? 'sem_dados'}>{nota ?? '—'}</span>
        <span className="cartao__texto">
          <span className="cartao__nome">
            {praia.nome}
            <SeloVeredito veredito={veredito} />
          </span>
          {vento && <span className="cartao__linha">{vento}</span>}
          <span className="cartao__linha">{textoJanela}</span>
        </span>
      </Link>
    </li>
  );
}