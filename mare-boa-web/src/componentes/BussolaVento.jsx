import { DIRECOES, nomeDaDirecao } from '../utils/direcao.js';

// Escala em raiz quadrada: velocidades baixas continuam visíveis e 40 nós ou mais enchem o mostrador
const raio = (kn) => 68 * Math.sqrt(Math.min(Math.max(kn, 0), 40) / 40);
const ponto = (b, r) => {
  const a = (b * Math.PI) / 180;
  return [100 + r * Math.sin(a), 100 - r * Math.cos(a)];
};
const f = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const xy = ([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`;

const CARDINAIS_GRANDES = [[0, 'N'], [90, 'L'], [180, 'S'], [270, 'O']];
const CARDINAIS_PEQUENOS = [[45, 'NE'], [135, 'SE'], [225, 'SO'], [315, 'NO']];

// A agulha aponta para o lado de onde o vento vem; o trecho laranja é a rajada
export default function BussolaVento({ graus, orientacaoCosta, ventoNos, rajadaNos, relativa }) {
  const temRajada = rajadaNos !== null && rajadaNos !== undefined && rajadaNos > ventoNos;
  const vento = ponto(graus, raio(ventoNos));
  const rajada = temRajada ? ponto(graus, raio(rajadaNos)) : null;
  const marcador = [ponto(graus, 76), ponto(graus - 4.5, 91), ponto(graus + 4.5, 91)];
  const descricao = `Vento de ${Math.round(ventoNos)} nós vindo de ${nomeDaDirecao(graus)}, ${Math.round(graus)} graus${temRajada ? `, com rajada de ${Math.round(rajadaNos)} nós` : ''}`;

  return (
    <>
      <svg className="bussola__svg" viewBox="0 0 200 200" role="img" aria-label={descricao}>
        <circle cx="100" cy="100" r="86" fill="#0F3556" />
        <path d={`M100 100L${f(ponto(orientacaoCosta - 90, 86))} A86 86 0 0 1 ${f(ponto(orientacaoCosta + 90, 86))} Z`} fill="#19C3D6" fillOpacity=".28" />
        <circle cx="100" cy="100" r="86" fill="none" stroke="#2D6A94" strokeWidth="2" />

        {[10, 20, 30].map((kn) => (
          <circle key={kn} cx="100" cy="100" r={raio(kn)} fill="none" stroke="#2D6A94" strokeWidth="1.5" strokeDasharray="2 4" />
        ))}
        {[10, 30].map((kn) => {
          const [x, y] = ponto(160, raio(kn));
          return <text key={kn} x={x} y={y + 3} fontSize="10" fill="#8FB3CC" textAnchor="middle">{kn === 30 ? '30 nós' : kn}</text>;
        })}

        {Array.from({ length: 36 }, (_, i) => i * 10).map((b) => {
          const grande = b % 90 === 0;
          const a = ponto(b, grande ? 72 : b % 30 === 0 ? 77 : 81);
          const z = ponto(b, 86);
          return (
            <line key={b} x1={a[0]} y1={a[1]} x2={z[0]} y2={z[1]}
              stroke={grande ? '#fff' : '#8FB3CC'} strokeWidth={grande ? 2.5 : 1.5} />
          );
        })}
        {CARDINAIS_GRANDES.map(([b, t]) => {
          const [x, y] = ponto(b, 63);
          return <text key={t} x={x} y={y + 5} fontSize="14" fontWeight="700" fill="#fff" textAnchor="middle">{t}</text>;
        })}
        {CARDINAIS_PEQUENOS.map(([b, t]) => {
          const [x, y] = ponto(b, 64);
          return <text key={t} x={x} y={y + 4} fontSize="10" fill="#8FB3CC" textAnchor="middle">{t}</text>;
        })}
        {(() => {
          const [mx, my] = ponto(orientacaoCosta - 35, 50);
          const [tx, ty] = ponto(orientacaoCosta + 215, 50);
          return (
            <>
              <text x={mx} y={my} fontSize="11" fontWeight="700" fill="#7FE3EE" textAnchor="middle">mar</text>
              <text x={tx} y={ty} fontSize="11" fontWeight="700" fill="#9FB8CC" textAnchor="middle">terra</text>
            </>
          );
        })()}

        {rajada && (
          <>
            <line x1={vento[0]} y1={vento[1]} x2={rajada[0]} y2={rajada[1]} stroke="#F47A2C" strokeWidth="3.5" strokeDasharray="4 4" strokeLinecap="round" />
            <circle cx={rajada[0]} cy={rajada[1]} r="4.5" fill="#F47A2C" stroke="#0A2A45" strokeWidth="2" />
          </>
        )}
        <line x1="100" y1="100" x2={vento[0]} y2={vento[1]} stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        <circle cx={vento[0]} cy={vento[1]} r="5" fill="#fff" stroke="#0A2A45" strokeWidth="2" />
        <circle cx="100" cy="100" r="4" fill="#0A2A45" stroke="#fff" strokeWidth="2" />
        <polygon points={marcador.map(xy).join(' ')} fill="#19C3D6" stroke="#0A2A45" strokeWidth="1.5" />
      </svg>

      <div className="bussola__valores">
        <div>
          <b>{Math.round(ventoNos)} nós</b>
          <span>vento médio</span>
        </div>
        {temRajada && (
          <div className="bussola__rajada">
            <b>{Math.round(rajadaNos)} nós</b>
            <span>rajada</span>
          </div>
        )}
      </div>
      <p className="bussola__de">Vindo de {nomeDaDirecao(graus)}, {Math.round(graus)}°</p>
      {relativa && DIRECOES[relativa] && <p className="bussola__rel">{DIRECOES[relativa].texto}</p>}
    </>
  );
}