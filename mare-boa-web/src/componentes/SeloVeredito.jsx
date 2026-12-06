import { VEREDITOS } from '../utils/veredito.js';

export default function SeloVeredito({ veredito }) {
  const dados = VEREDITOS[veredito] ?? VEREDITOS.sem_dados;
  const chave = VEREDITOS[veredito] ? veredito : 'sem_dados';

  return (
    <span className="selo" data-v={chave}>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={dados.icone} />
      </svg>
      {dados.rotulo}
    </span>
  );
}