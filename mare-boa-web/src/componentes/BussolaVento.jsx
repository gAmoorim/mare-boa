import { DIRECOES, pontoCardinal } from '../utils/direcao.js';

const C = 110;
const R = 84;
const rad = (graus) => (graus * Math.PI) / 180;
// Graus de bússola (0 = norte, sentido horário) para coordenadas do SVG
const ponto = (graus, raio) => [C + raio * Math.sin(rad(graus)), C - raio * Math.cos(rad(graus))];

export default function BussolaVento({ graus, orientacaoCosta, ventoNos, rajadaNos, relativa }) {
  const [x1, y1] = ponto(orientacaoCosta - 90, R);
  const [x2, y2] = ponto(orientacaoCosta + 90, R);
  const [mx, my] = ponto(orientacaoCosta, R * 0.55);
  const [tx, ty] = ponto(orientacaoCosta + 180, R * 0.55);
  const cardeal = pontoCardinal(graus);
  const direcao = DIRECOES[relativa];

  return (
    <div className="bussola">
      <svg viewBox="0 0 220 220" role="img" aria-label={`Vento de ${Math.round(ventoNos)} nós vindo de ${cardeal}, ${Math.round(graus)} graus`}>
        <circle className="bussola__terra" cx={C} cy={C} r={R} />
        <path className="bussola__mar" d={`M${C} ${C}L${x1} ${y1}A${R} ${R} 0 0 1 ${x2} ${y2}Z`} />
        <circle className="bussola__aro" cx={C} cy={C} r={R} />
        <text className="bussola__letra" x="110" y="18">N</text>
        <text className="bussola__letra" x="203" y="115">L</text>
        <text className="bussola__letra" x="110" y="212">S</text>
        <text className="bussola__letra" x="17" y="115">O</text>
        <text className="bussola__area" x={mx} y={my} dominantBaseline="middle">MAR</text>
        <text className="bussola__area" x={tx} y={ty} dominantBaseline="middle">TERRA</text>
        <g transform={`rotate(${graus} ${C} ${C})`}>
          <line className="bussola__seta" x1={C} y1={C - R + 8} x2={C} y2={C - R * 0.34} />
          <path className="bussola__seta" d={`M${C} ${C - R * 0.1}L${C - 11} ${C - R * 0.36}L${C + 11} ${C - R * 0.36}Z`} />
        </g>
      </svg>

      <div>
        <p className="bussola__valor">{Math.round(ventoNos)} nós</p>
        {rajadaNos !== null && rajadaNos !== undefined && (
          <p className="bussola__linha">Rajada de {Math.round(rajadaNos)} nós</p>
        )}
        <p className="bussola__linha">Vindo de {cardeal} ({Math.round(graus)}°)</p>
        {direcao && (
          <>
            <span className="chip">{direcao.rotulo}</span>
            <p className="bussola__linha">{direcao.texto}</p>
          </>
        )}
      </div>
    </div>
  );
}