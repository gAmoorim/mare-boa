import { Link } from 'react-router-dom';
import SeloVeredito from './SeloVeredito.jsx';
import { linhasDeJanela } from '../utils/referencia.js';

export default function CartaoPraia({ praia, referencia, luz, destaque = false, ativo = false, aoDestacar }) {
  const { nota, veredito } = referencia;

  const vento = luz && praia.vento_nos !== null
    ? `Vento ${Math.round(praia.vento_nos)} nós${praia.direcao_relativa ? ` · ${praia.direcao_relativa}` : ''}`
    : null;

  return (
    <li>
      <Link
        to={`/praia/${praia.slug}`}
        className={`cartao${destaque ? ' cartao--destaque' : ''}${ativo ? ' cartao--ativo' : ''}`}
        onMouseEnter={() => aoDestacar?.(praia.slug)}
        onMouseLeave={() => aoDestacar?.(null)}
        onFocus={() => aoDestacar?.(praia.slug)}
        onBlur={() => aoDestacar?.(null)}
      >
        <span className="nota" data-v={veredito ?? 'sem_dados'}>{nota ?? '—'}</span>
        <span className="cartao__texto">
          <span className="cartao__nome">
            {praia.nome}
            <SeloVeredito veredito={veredito} />
          </span>
          {vento && <span className="cartao__linha">{vento}</span>}
          {linhasDeJanela(praia, luz).map((linha) => (
            <span key={linha} className="cartao__linha">{linha}</span>
          ))}
        </span>
      </Link>
    </li>
  );
}