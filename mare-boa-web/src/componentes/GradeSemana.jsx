import { VEREDITOS } from '../utils/veredito.js';
import { horaFortaleza } from '../utils/formato.js';

const HORAS = Array.from({ length: 13 }, (_, i) => i + 5); // 5h até 17h
const LEGENDA = ['otimo', 'bom', 'regular', 'fraco', 'nao_recomendado'];

function horasDaJanela(janela) {
    if (!janela) return null;
    return { de: horaFortaleza(janela.inicio), ate: horaFortaleza(janela.fim) - 1 };
}

function resumoDoDia(r, encerrada) {
  if (!r || r.nota_dia === null) return 'sem dados';
  const j = horasDaJanela(r.janela);
  if (!j) return `${r.nota_dia} · sem janela`;
  return `${r.nota_dia} · ${j.de}–${j.ate + 1}h${encerrada ? ' (já passou)' : ''}`;
}

function descricao(rotuloDia, hora, h) {
  if (!h || h.nota === null) return `${rotuloDia}, ${hora}h: sem dados`;
  if (h.bloqueada) return `${rotuloDia}, ${hora}h: bloqueada por segurança`;
  return `${rotuloDia}, ${hora}h: nota ${h.nota}, ${VEREDITOS[h.veredito]?.rotulo ?? 'sem dados'}`;
}

export default function GradeSemana({ dias, resumos, aoEscolherDia }) {
  const porData = new Map((resumos ?? []).map((r) => [r.data, r]));
  const horaAgora = horaFortaleza(new Date());

  return (
    <div className="semana">
      <div className="semana__rolagem" tabIndex={0} role="region" aria-label="Grade dos próximos 7 dias. Role para os lados para ver todas as horas">
        <table className="grade">
          <caption className="so-leitor">
            Nota por hora nos próximos 7 dias. As células com contorno marcam a melhor janela de cada dia.
          </caption>
          <thead>
            <tr>
              <th scope="col"><span className="so-leitor">Dia</span></th>
              {HORAS.map((hr) => <th key={hr} scope="col">{hr}h</th>)}
            </tr>
          </thead>
          <tbody>
            {dias.map((d, i) => {
              const r = porData.get(d.chave);
              const j = horasDaJanela(r?.janela);
              const encerrada = i === 0 && j && horaAgora > j.ate;
              const porHora = new Map(d.horas.map((h) => [horaFortaleza(h.data_hora), h]));

              return (
                <tr key={d.chave}>
                  <th scope="row">
                    <button type="button" className="grade__dia" onClick={() => aoEscolherDia(i)} aria-label={`Ver os gráficos de ${d.rotulo}`}>
                      <span className="grade__rotulo">{d.rotulo}</span>
                      <span className="grade__resumo">{resumoDoDia(r, encerrada)}</span>
                    </button>
                  </th>
                  {HORAS.map((hr) => {
                    const h = porHora.get(hr);
                    const v = h?.veredito ?? 'sem_dados';
                    const semNota = !h || h.nota === null;
                    const texto = semNota ? '–' : h.bloqueada ? '✕' : h.nota;
                    const classes = [
                      'grade__celula',
                      j && hr >= j.de && hr <= j.ate ? 'grade__celula--janela' : '',
                      i === 0 && hr < horaAgora ? 'grade__celula--passada' : '',
                    ].join(' ').trim();

                    return (
                      <td key={hr} data-v={v} className={classes}>
                        <span aria-hidden="true">{texto}</span>
                        <span className="so-leitor">{descricao(d.rotulo, hr, h)}</span>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ul className="semana__legenda" aria-label="Legenda da grade">
        {LEGENDA.map((v) => (
          <li key={v} data-v={v}><i aria-hidden="true" />{VEREDITOS[v].rotulo}</li>
        ))}
        <li><span className="semana__contorno" aria-hidden="true" />Melhor janela do dia</li>
        <li><b aria-hidden="true">✕</b> Bloqueada por segurança</li>
      </ul>
    </div>
  );
}