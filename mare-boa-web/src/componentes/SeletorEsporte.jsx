import { ESPORTES, NIVEIS } from '../utils/veredito.js';

export default function SeletorEsporte({ esporte, nivel, aoMudar, disponiveis }) {
  const opcoes = disponiveis ? ESPORTES.filter((e) => disponiveis.includes(e.slug)) : ESPORTES;

  return (
    <div className="seletor">
      <div className="seletor__esportes" role="group" aria-label="Esporte">
        {opcoes.map((e) => (
          <button
            key={e.slug}
            type="button"
            className="pilula"
            aria-pressed={e.slug === esporte}
            onClick={() => aoMudar({ esporte: e.slug })}
          >
            {e.nome}
          </button>
        ))}
      </div>
      <label className="seletor__nivel">
        <span>Nível</span>
        <select value={nivel} onChange={(ev) => aoMudar({ nivel: ev.target.value })}>
          {NIVEIS.map((n) => (
            <option key={n.slug} value={n.slug}>{n.nome}</option>
          ))}
        </select>
      </label>
    </div>
  );
}