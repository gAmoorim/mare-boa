import { useId, useState } from 'react';

export default function Campo({ rotulo, tipo = 'text', valor, aoMudar, ajuda, className, ...resto }) {
  const id = useId();
  const [visivel, setVisivel] = useState(false);
  const ehSenha = tipo === 'password';

  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className="campo__linha">
        <input
          id={id}
          className={className}
          type={ehSenha && visivel ? 'text' : tipo}
          value={valor}
          onChange={(ev) => aoMudar(ev.target.value)}
          aria-describedby={ajuda ? `${id}-ajuda` : undefined}
          {...resto}
        />
        {ehSenha && (
          <button type="button" className="campo__ver" aria-pressed={visivel} onClick={() => setVisivel((v) => !v)}>
            {visivel ? 'Ocultar' : 'Mostrar'}
          </button>
        )}
      </div>
      {ajuda && <p id={`${id}-ajuda`} className="campo__ajuda">{ajuda}</p>}
    </div>
  );
}