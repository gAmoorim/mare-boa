import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/cliente.js';
import { usePreferencias } from '../hooks/usePreferencias.js';
import { linhasDeJanela } from '../utils/referencia.js';
import { faixaJanela, horaFortaleza } from '../utils/formato.js';
import { ROTULOS_SEGURANCA } from '../utils/seguranca.js';
import { useTitulo } from '../hooks/useTitulo.js';
import { agruparPorDia, linhasDoGrafico, extremo, num } from '../utils/serieHoras.js';
import SeletorEsporte from '../componentes/SeletorEsporte.jsx';
import SeletorDia from '../componentes/SeletorDia.jsx';
import FaixaAtualizacao from '../componentes/FaixaAtualizacao.jsx';
import SeloVeredito from '../componentes/SeloVeredito.jsx';
import BussolaVento from '../componentes/BussolaVento.jsx';
import GraficoHoras from '../componentes/GraficoHoras.jsx';
import GradeSemana from '../componentes/GradeSemana.jsx';
import '../estilos/home.css';
import '../estilos/praia.css';

const S_NOTA = [{ chave: 'nota', nome: 'Nota', unidade: '/100', tipo: 'bar', cor: '#2bd67b', porVeredito: true }];
const S_VENTO = [
  { chave: 'vento', nome: 'Vento', unidade: 'nós', tipo: 'area', cor: '#062a47', casas: 1 },
  { chave: 'rajada', nome: 'Rajada', unidade: 'nós', tipo: 'line', cor: '#c2410c', tracejado: true, casas: 1 },
];
const S_ONDAS = [
  { chave: 'onda', nome: 'Altura', unidade: 'm', tipo: 'area', cor: '#0b6e8f', casas: 2 },
  { chave: 'periodo', nome: 'Período', unidade: 's', tipo: 'line', cor: '#b45309', eixo: 'dir', casas: 1 },
];
const S_MARE = [{ chave: 'mare', nome: 'Nível do mar', unidade: 'm', tipo: 'line', cor: '#0b6e8f', casas: 2 }];
const S_CHUVA = [
  { chave: 'chuva', nome: 'Chuva', unidade: 'mm', tipo: 'bar', cor: '#1f5f8f', casas: 1 },
  { chave: 'prob', nome: 'Probabilidade', unidade: '%', tipo: 'line', cor: '#6d28d9', eixo: 'dir' },
];
const S_TEMP_UV = [
  { chave: 'temp', nome: 'Temperatura', unidade: '°C', tipo: 'line', cor: '#c2410c', casas: 1 },
  { chave: 'uv', nome: 'Índice UV', unidade: '', tipo: 'bar', cor: '#7c3aed', eixo: 'dir', casas: 1 },
];

const txt = (ext, unidade, casas = 0) => (ext ? `${num(ext.valor, casas)} ${unidade} às ${ext.rotulo}` : 'sem dado');

function CartaoJanela({ titulo, dia }) {
  return (
    <article className="janela">
      <span className="nota" data-v={dia.veredito ?? 'sem_dados'}>{dia.nota_dia ?? '—'}</span>
      <div>
        <h3>{titulo}</h3>
        {dia.janela ? (
          <p className="janela__faixa">{faixaJanela(dia.janela)}</p>
        ) : (
          <p className="janela__msg">{dia.mensagem ?? 'Sem janela boa neste dia'}</p>
        )}
        {dia.nota_dia !== null && <SeloVeredito veredito={dia.veredito} />}
      </div>
    </article>
  );
}

export default function Praia() {
  const { slug } = useParams();
  const [{ esporte: preferido, nivel }, atualizarPrefs] = usePreferencias();
  const [diaEscolhido, setDiaEscolhido] = useState(null);

  const base = useQuery({ queryKey: ['praia', slug], queryFn: () => api(`/praias/${slug}`) });
  useTitulo(base.data?.praia?.nome);
  const esportesDaPraia = base.data?.esportes ?? [];
  const esporte = esportesDaPraia.some((e) => e.slug === preferido) ? preferido : esportesDaPraia[0]?.slug;

  const detalhe = useQuery({
    queryKey: ['praia', slug, esporte, nivel],
    queryFn: () => api(`/praias/${slug}?esporte=${esporte}&nivel=${nivel}`),
    enabled: Boolean(esporte),
    placeholderData: (anterior) => anterior,
  });
  const previsao = useQuery({
    queryKey: ['previsao', slug, esporte, nivel],
    queryFn: () => api(`/praias/${slug}/previsao?esporte=${esporte}&nivel=${nivel}`),
    enabled: Boolean(esporte),
    placeholderData: (anterior) => anterior,
  });
  const semana = useQuery({
    queryKey: ['semana', slug, esporte, nivel],
    queryFn: () => api(`/praias/${slug}/semana?esporte=${esporte}&nivel=${nivel}`),
    enabled: Boolean(esporte),
    placeholderData: (anterior) => anterior,
  })

  if (base.isPending) {
    return <div className="limite"><div className="esqueleto" style={{ marginTop: 24, height: 220 }} /></div>;
  }

  if (base.isError) {
    const naoAchou = base.error.status === 404;
    return (
      <div className="limite" style={{ paddingTop: 24 }}>
        <div className="erro" role="alert">
          <p>{naoAchou ? 'Praia não encontrada.' : base.error.message}</p>
          {naoAchou
            ? <Link className="botao" to="/">Voltar às praias</Link>
            : <button type="button" className="botao" onClick={() => base.refetch()}>Tentar de novo</button>}
        </div>
      </div>
    );
  }

  const { praia } = base.data;
  const dados = detalhe.data;
  const e = dados?.esporte;
  const luz = e?.agora?.luz ?? true;
  const heroNota = e ? (luz ? e.agora.nota : e.amanha.nota_dia) : null;
  const heroVeredito = e ? (luz ? e.agora.veredito : e.amanha.veredito) : 'sem_dados';
  const linhas = e ? linhasDeJanela({ hoje: e.hoje, amanha: e.amanha }, luz) : [];

  const horaCheia = Math.floor(Date.now() / 3600000) * 3600000;
  const agoraHora = previsao.data?.horas.find((h) => new Date(h.data_hora).getTime() === horaCheia);
  const temVento = agoraHora && agoraHora.vento_nos !== null && agoraHora.direcao_vento_graus !== null;

  const bloqueioAgora = luz && e?.agora?.bloqueada
    ? e.agora.alertas_seguranca.map((a) => ROTULOS_SEGURANCA[a] ?? a).join(', ')
    : null;

  // Gráficos: o dia escolhido (à noite, começa por amanhã)
  const dias = previsao.data ? agruparPorDia(previsao.data.horas) : [];
  const indiceDia = Math.min(diaEscolhido ?? (luz ? 0 : 1), Math.max(dias.length - 1, 0));
  const lin = dias[indiceDia] ? linhasDoGrafico(dias[indiceDia].horas) : [];
  const agoraRotulo = indiceDia === 0 ? `${horaFortaleza(new Date())}h` : null;

  const escolherDia = (i) => {
    setDiaEscolhido(i);
    document.getElementById('t-horas')?.scrollIntoView({ block: 'start' });
  };

  const notaMax = extremo(lin, 'nota');
  const ventoMax = extremo(lin, 'vento');
  const rajadaMax = extremo(lin, 'rajada');
  const ondaMax = extremo(lin, 'onda');
  const periodoMax = extremo(lin, 'periodo');
  const mareMin = extremo(lin, 'mare', 'min');
  const mareMax = extremo(lin, 'mare', 'max');
  const probMax = extremo(lin, 'prob');
  const tempMax = extremo(lin, 'temp');
  const uvMax = extremo(lin, 'uv');
  const chuvaTotal = lin.reduce((soma, l) => soma + (l.chuva ?? 0), 0);

  return (
    <>
      <section className="hero">
        <div className="limite hero__interno">
          <div className="hero__texto">
            <Link to="/" className="voltar">← Todas as praias</Link>
            <h1>{praia.nome}</h1>
            <p className="hero__sub">{praia.cidade} · CE</p>
            {dados && <FaixaAtualizacao atualizadoEm={dados.atualizado_em} desatualizado={dados.desatualizado} />}
            <SeletorEsporte
              esporte={esporte}
              nivel={nivel}
              aoMudar={atualizarPrefs}
              disponiveis={esportesDaPraia.map((s) => s.slug)}
            />
              {esporte && (
              <Link className="pilula pilula--link" to={`/conta?praia=${slug}&esporte=${esporte}`}>
                Criar alerta para {praia.nome}
              </Link>
            )}
          </div>

          {e && (
            <div className="melhor">
              <span className="melhor__nota" data-v={heroVeredito}>{heroNota ?? '—'}</span>
              <div>
                <p className="melhor__rotulo">{luz ? 'Agora' : 'Amanhã'}</p>
                <p className="melhor__nome"><SeloVeredito veredito={heroVeredito} /></p>
                {linhas.map((linha) => <p key={linha} className="melhor__linha">{linha}</p>)}
              </div>
            </div>
          )}
        </div>
        <svg className="hero__onda" viewBox="0 0 1280 28" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 14C160 0 320 0 480 14S800 28 960 14 1200 0 1280 14V28H0Z" />
        </svg>
      </section>

      <div className="limite" style={{ paddingTop: 12 }}>
        {bloqueioAgora && (
          <p className="alerta-seguranca" role="alert">
            Condições bloqueadas agora por segurança: {bloqueioAgora}.
          </p>
        )}
        {detalhe.isError && !dados && (
          <div className="erro" role="alert">
            <p>{detalhe.error.message}</p>
            <button type="button" className="botao" onClick={() => detalhe.refetch()}>Tentar de novo</button>
          </div>
        )}
      </div>

      <div className="limite praia__grade">
        <section aria-labelledby="t-janelas">
          <h2 id="t-janelas">Melhor janela</h2>
          {e ? (
            <div className="janelas">
              <CartaoJanela titulo="Hoje" dia={e.hoje} />
              <CartaoJanela titulo="Amanhã" dia={e.amanha} />
            </div>
          ) : (
            <div className="esqueleto" style={{ height: 170 }} />
          )}
        </section>

        <section aria-labelledby="t-vento">
          <h2 id="t-vento">Vento agora</h2>
          <div className="painel">
            {previsao.isPending && <div className="esqueleto" style={{ height: 200 }} />}
            {previsao.isError && !previsao.data && (
              <>
                <p role="alert">{previsao.error.message}</p>
                <button type="button" className="botao" onClick={() => previsao.refetch()}>Tentar de novo</button>
              </>
            )}
            {previsao.data && (temVento ? (
              <BussolaVento
                graus={agoraHora.direcao_vento_graus}
                orientacaoCosta={previsao.data.praia.orientacao_costa_graus}
                ventoNos={agoraHora.vento_nos}
                rajadaNos={agoraHora.rajada_nos}
                relativa={agoraHora.direcao_relativa}
              />
            ) : (
              <p>Sem dado de vento para este horário.</p>
            ))}
          </div>
        </section>
      </div>

      {dias.length > 0 && (
        <section className="limite semana-secao" aria-labelledby="t-semana">
          <h2 id="t-semana">Próximos 7 dias</h2>
          <GradeSemana dias={dias} resumos={semana.data?.dias} aoEscolherDia={escolherDia} />
        </section>
      )}

      {dias.length > 0 && (
        <section className="limite graficos" aria-labelledby="t-horas">
          <h2 id="t-horas">Hora a hora</h2>
          <SeletorDia dias={dias} indice={indiceDia} aoMudar={setDiaEscolhido} />

          <div className="graficos__grade">
            <GraficoHoras
              titulo="Nota por hora"
              resumo={notaMax ? `Melhor hora: ${notaMax.rotulo} (nota ${notaMax.valor})` : 'Sem notas para este dia'}
              dados={lin}
              series={S_NOTA}
              dominioEsq={[0, 100]}
              agora={agoraRotulo}
            />
            <GraficoHoras
              titulo="Vento e rajada"
              resumo={`Vento máx. ${txt(ventoMax, 'nós')} · rajada máx. ${txt(rajadaMax, 'nós')}`}
              dados={lin}
              series={S_VENTO}
              agora={agoraRotulo}
            />
            <GraficoHoras
              titulo="Ondas"
              resumo={`Altura máx. ${txt(ondaMax, 'm', 1)} · período máx. ${txt(periodoMax, 's', 1)}`}
              dados={lin}
              series={S_ONDAS}
              agora={agoraRotulo}
            />
            <GraficoHoras
              titulo="Maré"
              selo={previsao.data.mare_estimada ? 'estimada' : null}
              resumo={mareMin && mareMax
                ? `Entre ${num(mareMin.valor, 2)} m (${mareMin.rotulo}) e ${num(mareMax.valor, 2)} m (${mareMax.rotulo})`
                : 'sem dado'}
              aviso="O nível do mar vem do modelo do Open-Meteo e pode errar perto da costa. Não substitui a tábua de marés oficial."
              dados={lin}
              series={S_MARE}
              dominioEsq={['auto', 'auto']}
              agora={agoraRotulo}
            />
            <GraficoHoras
              titulo="Chuva"
              resumo={`Total do dia: ${num(chuvaTotal, 1)} mm · probabilidade máx. ${probMax ? `${num(probMax.valor)}% às ${probMax.rotulo}` : 'sem dado'}`}
              dados={lin}
              series={S_CHUVA}
              dominioDir={[0, 100]}
              agora={agoraRotulo}
            />
            <GraficoHoras
              titulo="Temperatura e UV"
              resumo={`Máx. ${txt(tempMax, '°C', 1)} · UV máx. ${uvMax ? `${num(uvMax.valor, 1)} às ${uvMax.rotulo}${uvMax.valor >= 8 ? ' (use protetor solar)' : ''}` : 'sem dado'}`}
              dados={lin}
              series={S_TEMP_UV}
              dominioEsq={['auto', 'auto']}
              dominioDir={[0, 12]}
              agora={agoraRotulo}
            />
          </div>
        </section>
      )}
    </>
  );
}