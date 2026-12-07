import {
  ResponsiveContainer, ComposedChart, Area, Line, Bar, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ReferenceArea,
} from 'recharts';
import { VEREDITOS } from '../utils/veredito.js';
import { num } from '../utils/serieHoras.js';

const COR_VEREDITO = {
  otimo: '#2bd67b',
  bom: '#b6e84a',
  regular: '#ffc21a',
  fraco: '#ff8a3d',
  nao_recomendado: '#ff5c5c',
  sem_dados: '#dfe7ec',
};

function Dica({ active, payload, label, series }) {
  if (!active || !payload?.length) return null;
  const linha = payload[0].payload;

  return (
    <div className="dica">
      <p className="dica__hora">{label}</p>
      {series.map((s) => {
        const v = linha[s.chave];
        const texto = v === null || v === undefined ? '—' : `${num(v, s.casas ?? 0)} ${s.unidade}`.trim();
        return (
          <p key={s.chave} className="dica__linha">
            <i style={{ background: s.cor }} aria-hidden="true" />
            {s.nome}: <b>{texto}</b>
          </p>
        );
      })}
      {series.some((s) => s.porVeredito) && linha.veredito && (
        <p className="dica__linha">{VEREDITOS[linha.veredito]?.rotulo}</p>
      )}
    </div>
  );
}

export default function GraficoHoras({
  titulo, resumo, dados, series, selo, aviso, agora,
  dominioEsq = [0, 'auto'], dominioDir = [0, 'auto'],
}) {
  const temDir = series.some((s) => s.eixo === 'dir');
  const tique = { fontSize: 12, fill: '#41525c' };

  return (
    <figure className="grafico">
      <figcaption>
        <h3>
          {titulo}
          {selo && <span className="chip">{selo}</span>}
        </h3>
        {resumo && <p className="grafico__resumo">{resumo}</p>}
      </figcaption>

      {/* O gráfico é visual; o texto acima traz os mesmos valores para leitores de tela */}
      <div className="grafico__area" aria-hidden="true">
        <ResponsiveContainer width="100%" height={200}>
          <ComposedChart data={dados} margin={{ top: 8, right: temDir ? 4 : 12, bottom: 0, left: -8 }}>
            <CartesianGrid stroke="#e3ecf1" vertical={false} />
            <ReferenceArea yAxisId="esq" x1="0h" x2="4h" fill="#0a1a24" fillOpacity={0.07} />
            <ReferenceArea yAxisId="esq" x1="18h" x2="23h" fill="#0a1a24" fillOpacity={0.07} />
            <XAxis dataKey="rotulo" interval={2} tick={tique} tickLine={false} />
            <YAxis yAxisId="esq" domain={dominioEsq} width={44} tick={tique} tickLine={false} axisLine={false} />
            {temDir && (
              <YAxis yAxisId="dir" orientation="right" domain={dominioDir} width={36} tick={tique} tickLine={false} axisLine={false} />
            )}
            <Tooltip content={<Dica series={series} />} />
            {agora && (
              <ReferenceLine
                yAxisId="esq"
                x={agora}
                stroke="#062a47"
                strokeDasharray="4 3"
                label={{ value: 'agora', position: 'top', fontSize: 12, fill: '#062a47' }}
              />
            )}
            {series.map((s) => {
              const comum = {
                dataKey: s.chave,
                name: s.nome,
                yAxisId: s.eixo === 'dir' ? 'dir' : 'esq',
                isAnimationActive: false,
              };
              if (s.tipo === 'bar') {
                return (
                  <Bar key={s.chave} {...comum} fill={s.cor} radius={[3, 3, 0, 0]}>
                    {s.porVeredito &&
                      dados.map((d, i) => <Cell key={i} fill={COR_VEREDITO[d.veredito] ?? COR_VEREDITO.sem_dados} />)}
                  </Bar>
                );
              }
              if (s.tipo === 'area') {
                return (
                  <Area key={s.chave} {...comum} type="monotone" stroke={s.cor} strokeWidth={2.5}
                    fill={s.cor} fillOpacity={0.18} dot={false} connectNulls />
                );
              }
              return (
                <Line key={s.chave} {...comum} type="monotone" stroke={s.cor} strokeWidth={2.5}
                  strokeDasharray={s.tracejado ? '6 4' : undefined} dot={false} connectNulls />
              );
            })}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      <ul className="grafico__legenda">
        {series.map((s) => (
          <li key={s.chave}>
            <i style={{ background: s.cor }} aria-hidden="true" />
            {s.nome}{s.unidade ? ` (${s.unidade})` : ''}
          </li>
        ))}
      </ul>
      {aviso && <p className="grafico__aviso">{aviso}</p>}
    </figure>
  );
}