import { Link } from 'react-router-dom';
import { useTitulo } from '../hooks/useTitulo.js';

export default function NaoEncontrada() {
  useTitulo('Página não encontrada');

  return (
    <div className="limite" style={{ padding: '40px 16px' }}>
      <h1>Página não encontrada</h1>
      <p>O endereço que você abriu não existe ou foi movido.</p>
      <Link className="botao" to="/" style={{ display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }}>
        Ver as praias
      </Link>
    </div>
  );
}