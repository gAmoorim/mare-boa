import { Link } from 'react-router-dom';
import FotoPraia from './FotoPraia.jsx';
import PilulaVeredito from './PilulaVeredito.jsx';
import Regua from './Regua.jsx';
import Icone from '../Icones.jsx';
import { linhasDeJanela } from '../../utils/referencia.js';
import { faixaJanela } from '../../utils/formato.js';
import { formatarKm } from '../../utils/geo.js';

export default function LinhaPraia({ item, mostrarHoje, km, ativo, aoDestacar }) {
  const { praia, ref } = item;
  const textoJanela = ref.janela ? `Janela das ${faixaJanela(ref.janela)}` : linhasDeJanela(praia, mostrarHoje)[0];
  const regua = praia.regua?.[mostrarHoje ? 'hoje' : 'amanha'];

  return (
    <li>
      <Link
        to={`/praia/${praia.slug}`}
        className={`linha${ativo ? ' linha--ativa' : ''}`}
        onMouseEnter={() => aoDestacar?.(praia.slug)}
        onMouseLeave={() => aoDestacar?.(null)}
        onFocus={() => aoDestacar?.(praia.slug)}
        onBlur={() => aoDestacar?.(null)}
      >
        <FotoPraia slug={praia.slug} />
        <span className="linha__texto">
          <span className="linha__nome">
            {praia.nome}
            <span className="linha__local">
              <Icone nome="pin" tamanho={13} />
              {praia.cidade}
            </span>
            {km != null && <span className="linha__dist">a {formatarKm(km)}</span>}
          </span>
          <span className="linha__janela">{textoJanela}</span>
          <Regua veredictos={regua} janela={ref.janela} />
        </span>
        <span className="linha__nota">
          <b>{ref.nota ?? '—'}</b>
          <PilulaVeredito veredito={ref.veredito} />
        </span>
      </Link>
    </li>
  );
}