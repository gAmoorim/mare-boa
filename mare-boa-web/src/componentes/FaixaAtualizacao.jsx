import { haQuanto } from '../utils/formato.js';

export default function FaixaAtualizacao({ atualizadoEm, desatualizado }) {
  const datas = [atualizadoEm?.clima, atualizadoEm?.mar].filter(Boolean).map((d) => new Date(d).getTime());
  if (datas.length === 0) return <p className="atualizacao">Ainda não há dados salvos.</p>;

  const quando = haQuanto(new Date(Math.min(...datas)).toISOString());

  if (desatualizado?.clima || desatualizado?.mar) {
    return (
      <p className="aviso" role="status">
        Os dados podem estar desatualizados: a última atualização foi {quando}. Mostrando o último dado salvo.
      </p>
    );
  }
  return <p className="atualizacao">Atualizado {quando}</p>;
}