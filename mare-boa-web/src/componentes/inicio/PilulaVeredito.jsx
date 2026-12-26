import { VEREDITOS } from '../../utils/veredito.js';

export default function PilulaVeredito({ veredito }) {
  const v = VEREDITOS[veredito] ? veredito : 'sem_dados';
  return (
    <span className="pilula-v" data-v={v}>
      <i aria-hidden="true" />
      {VEREDITOS[v].rotulo}
    </span>
  );
}