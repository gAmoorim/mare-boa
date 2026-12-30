import { VEREDITOS } from '../utils/veredito.js';
import { horaFortaleza } from '../utils/formato.js';

const HORAS = Array.from({ length: 13 }, (_, i) => i + 5); // 5h até 17h

// Nota de cada hora do dia; o contorno marca a melhor janela e ✕ marca hora bloqueada por segurança
export default function ReguaGrande({ linhas, janela, horaAgora = null }) {
  const de = janela ? horaFortaleza(janela.inicio) : null;
  const ate = janela ? horaFortaleza(janela.fim) : null;
  const porHora = new Map(linhas.map((l) => [l.hora, l]));
  const temBloqueio = HORAS.some((h) => porHora.get(h)?.bloqueada);
  const partesLegenda = [
    janela ? 'O contorno escuro marca a melhor janela.' : null,
    horaAgora !== null && horaAgora > 5 ? 'As horas esmaecidas já passaram.' : null,
    temBloqueio ? '✕ marca hora bloqueada por segurança, qualquer que seja a nota.' : null,
  ].filter(Boolean);

  return (
    <>
      <div className="regua-g__rolagem" tabIndex={0} role="region" aria-label="Nota de cada hora, das 5h às 17h. Role para os lados para ver todas">
        <ol className="regua-g">
          {HORAS.map((h) => {
            const l = porHora.get(h);
            const semNota = !l || l.nota === null;
            const v = semNota ? 'sem_dados' : l.bloqueada ? 'nao_recomendado' : l.veredito;
            const texto = semNota ? '–' : l.bloqueada ? '✕' : l.nota;
            const naJanela = janela && h >= de && h < ate;
            const passada = horaAgora !== null && h < horaAgora;
            const descricao = semNota
              ? `${h}h: sem dados`
              : l.bloqueada
                ? `${h}h: bloqueada por segurança`
                : `${h}h: nota ${l.nota}, ${VEREDITOS[l.veredito]?.rotulo ?? 'sem dados'}${naJanela ? ', na melhor janela' : ''}`;

            return (
              <li key={h} data-v={v} className={passada ? 'regua-g__passada' : undefined}>
                <div className={`regua-g__celula${naJanela ? ' regua-g__celula--janela' : ''}`} aria-hidden="true">{texto}</div>
                <div className="regua-g__hora" aria-hidden="true">{h}h</div>
                <span className="so-leitor">{descricao}</span>
              </li>
            );
          })}
        </ol>
      </div>
       {partesLegenda.length > 0 && <p className="regua-g__legenda">{partesLegenda.join(' ')}</p>}
    </>
  );
}