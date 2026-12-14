import { useId } from 'react';

export default function CampoSelect({ rotulo, valor, aoMudar, opcoes, vazio, ajuda, ...resto }) {
  const id = useId();

  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <select
        id={id}
        value={valor}
        onChange={(ev) => aoMudar(ev.target.value)}
        aria-describedby={ajuda ? `${id}-ajuda` : undefined}
        {...resto}
      >
        {vazio && <option value="">{vazio}</option>}
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>{o.rotulo}</option>
        ))}
      </select>
      {ajuda && <p id={`${id}-ajuda`} className="campo__ajuda">{ajuda}</p>}
    </div>
  );
}