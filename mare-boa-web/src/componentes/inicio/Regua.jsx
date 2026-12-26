import { horaFortaleza } from '../../utils/formato.js';

// Faixa das 5h às 17h: cada hora na cor do veredito; fora da melhor janela, mais clara
export default function Regua({ veredictos, janela }) {
  if (!veredictos) return null;
  const de = janela ? horaFortaleza(janela.inicio) : null;
  const ate = janela ? horaFortaleza(janela.fim) : null;

  return (
    <span className="regua" aria-hidden="true">
      {veredictos.map((v, i) => {
        const hora = 5 + i;
        const fora = janela && !(hora >= de && hora < ate);
        return <i key={hora} data-v={v} className={fora ? 'regua__fora' : undefined} />;
      })}
    </span>
  );
}