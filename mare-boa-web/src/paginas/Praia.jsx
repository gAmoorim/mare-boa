import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/cliente.js';
import { usePreferencias } from '../hooks/usePreferencias.js';
import { useTitulo } from '../hooks/useTitulo.js';
import { VEREDITOS } from '../utils/veredito.js';
import { linhasDeJanela } from '../utils/referencia.js';
import { faixaJanela, horaFortaleza } from '../utils/formato.js';
import { ROTULOS_SEGURANCA } from '../utils/seguranca.js';
import { isoDoHorario } from '../utils/quando.js';
import { agruparPorDia, linhasDoGrafico, extremo, num } from '../utils/serieHoras.js';
import SeletorEsporte from '../componentes/SeletorEsporte.jsx';
import SeletorDia from '../componentes/SeletorDia.jsx';
import FaixaAtualizacao from '../componentes/FaixaAtualizacao.jsx';
import SeloVeredito from '../componentes/SeloVeredito.jsx';
import BussolaVento from '../componentes/BussolaVento.jsx';
import GraficoHoras from '../componentes/GraficoHoras.jsx';
import GradeSemana from '../componentes/GradeSemana.jsx';
import ReguaGrande from '../componentes/ReguaGrande.jsx';
import DadosDoDia from '../componentes/DadosDoDia.jsx';
import Regua from '../componentes/inicio/Regua.jsx';
import { OndasHero, KiteHero } from '../componentes/inicio/ArteHero.jsx';
import '../estilos/inicio.css';
import '../estilos/praia.css';

const NOME_NA_FRASE = { kitesurf: 'kitesurf', surf: 'surf', sup: 'SUP' };

const S_VENTO = [
  { chave: 'vento', nome: 'Vento', unidade: 'nós', tipo: 'area', cor: '#0a2a45', casas: 1 },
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
const vazio = (v) => v === null || v === undefined;

// Veredito de cada hora das 5h às 17h, para a régua pequena
function veredictosDoDia(linhas) {
  return Array.from({ length: 13 }, (_, i) => {
    const l = linhas.find((x) => x.hora === 5 + i);
    if (!l || l.nota === null) return 'sem_dados';
    return l.bloqueada ? 'nao_recomendado' : l.veredito;
  });
}

function LinhaJanela({ titulo, dia, veredictos }) {
  return (
    <div className="pr-jan">
      <div className="pr-jan__topo">
        <h3>{titulo}</h3>
        {dia.nota_dia !== null && <SeloVeredito veredito={dia.veredito} />}
      </div>
      {dia.janela ? (
        <>
          <p className="pr-jan__faixa">{faixaJanela(dia.janela)}</p>
          <p className="pr-jan__nota">Nota média da janela: {dia.nota_dia}</p>
        </>
      ) : (
        <p className="pr-jan__msg">{dia.mensagem ?? 'Sem janela boa neste dia'}</p>
      )}
      {veredictos && <Regua veredictos={veredictos} janela={dia.janela} />}
    </div>
  );
}

function textoDaReguaDoDia({ horasDaRegua, ehHoje, horaAgora, janelaInteira, janelaRestante, motivos }) {
  if (horasDaRegua.length > 0 && horasDaRegua.every((l) => l.bloqueada)) {
    return `Nenhuma hora liberada neste dia${motivos ? `: ${motivos}` : ''}.`;
  }
  const liberadas = horasDaRegua.filter((l) => l.nota !== null && !l.bloqueada);
  const diaAcabou = ehHoje && horaAgora > 17;
  const candidatas = ehHoje && !diaAcabou ? liberadas.filter((l) => l.hora >= horaAgora) : liberadas;
  const melhorHora = extremo(candidatas, 'nota');
  const descreve = (j) => `das ${faixaJanela(j)}, com nota média ${j.nota_media}`;

  if (diaAcabou) {
    return `Hoje já terminou. ${janelaInteira ? `A melhor janela foi ${descreve(janelaInteira)}.` : 'Não houve uma janela de 2 horas seguidas com boa nota.'}${melhorHora ? ` A melhor hora foi às ${melhorHora.rotulo}, nota ${melhorHora.valor}.` : ''}`;
  }
  if (ehHoje) {
    return `${melhorHora ? `Para o resto do dia, a melhor hora é às ${melhorHora.rotulo}, nota ${melhorHora.valor}.` : 'Não há mais horas liberadas hoje.'} ${janelaRestante ? `A melhor janela vai ${descreve(janelaRestante)}.` : 'Não há mais uma janela de 2 horas seguidas com boa nota.'}`;
  }
  return `${melhorHora ? `A melhor hora é às ${melhorHora.rotulo}, nota ${melhorHora.valor}.` : 'Sem notas neste dia.'} ${janelaInteira ? `A melhor janela vai ${descreve(janelaInteira)}.` : 'Não há uma janela de 2 horas seguidas com boa nota.'}`;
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
  });

  if (base.isPending) {
    return <div className="limite"><div className="esqueleto" style={{ marginTop: 24, height: 260 }} /></div>;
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
  const nomeFrase = NOME_NA_FRASE[esporte] ?? esporte;

  const heroNota = e ? (luz ? e.agora.nota : e.amanha.nota_dia) : null;
  const heroVeredito = e ? (luz ? e.agora.veredito : e.amanha.veredito) : 'sem_dados';
  const linhasHero = e ? linhasDeJanela({ hoje: e.hoje, amanha: e.amanha }, luz) : [];

  // Hora em foco: a atual (de dia) ou o começo da janela de amanhã (à noite)
  const horaCheia = Math.floor(Date.now() / 3600000) * 3600000;
  const alvo = luz
    ? horaCheia
    : new Date(e?.amanha?.janela ? e.amanha.janela.inicio : isoDoHorario(1, 12)).getTime();
  const horaFoco = previsao.data?.horas.find((h) => new Date(h.data_hora).getTime() === alvo) ?? null;
  const rotuloFoco = horaFoco ? (luz ? 'agora' : `amanhã às ${horaFortaleza(horaFoco.data_hora)}h`) : '';
  const temVento = horaFoco && !vazio(horaFoco.vento_nos) && !vazio(horaFoco.direcao_vento_graus);

  const bloqueioAgora = luz && e?.agora?.bloqueada
    ? e.agora.alertas_seguranca.map((a) => ROTULOS_SEGURANCA[a] ?? a).join(', ')
    : null;

  // Dia escolhido para a régua e os gráficos (à noite, começa por amanhã)
  const dias = previsao.data ? agruparPorDia(previsao.data.horas) : [];
  const indiceDia = Math.min(diaEscolhido ?? (luz ? 0 : 1), Math.max(dias.length - 1, 0));
  const lin = dias[indiceDia] ? linhasDoGrafico(dias[indiceDia].horas) : [];
  const agoraRotulo = indiceDia === 0 ? `${horaFortaleza(new Date())}h` : null;
  const janelaDoDia = dias[indiceDia]
    ? semana.data?.dias.find((d) => d.data === dias[indiceDia].chave)?.janela ?? null
    : null;

  const escolherDia = (i) => {
    setDiaEscolhido(i);
    document.getElementById('t-horas')?.scrollIntoView({ block: 'start' });
  };

  // Texto da régua: só as horas mostradas (5h às 17h) e liberadas; hora bloqueada tem nota 0 por segurança
  const horasDaRegua = lin.filter((l) => l.hora >= 5 && l.hora <= 17);
  const resumoDoDia = dias[indiceDia] ? semana.data?.dias.find((d) => d.data === dias[indiceDia].chave) : null;
  const motivosDoDia = (resumoDoDia?.alertas_seguranca ?? []).map((a) => ROTULOS_SEGURANCA[a] ?? a).join(', ');
  const horaAgoraNum = horaFortaleza(new Date());
  const diaAcabou = indiceDia === 0 && horaAgoraNum > 17;
  const textoDaRegua = textoDaReguaDoDia({
    horasDaRegua,
    ehHoje: indiceDia === 0,
    horaAgora: horaAgoraNum,
    janelaInteira: janelaDoDia,
    janelaRestante: e?.hoje?.janela ?? null,
    motivos: motivosDoDia,
  });
  // Hoje, o contorno marca a janela do que ainda vem; com o dia encerrado, a que já aconteceu
  const janelaContorno = indiceDia === 0 && !diaAcabou ? (e?.hoje?.janela ?? null) : janelaDoDia;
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
      <section className="hero-in" aria-labelledby="titulo-praia">
        <OndasHero />
        <div className="limite hero-in__grade">
          <div className="hero-in__texto">
            <nav className="migalhas" aria-label="Você está em">
              <Link to="/">Início</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{praia.nome}</span>
            </nav>
            <h1 id="titulo-praia">{praia.nome}</h1>
            <p className="hero-in__sub">{praia.cidade}, Ceará</p>
            {dados && <FaixaAtualizacao atualizadoEm={dados.atualizado_em} desatualizado={dados.desatualizado} />}
            <SeletorEsporte
              esporte={esporte}
              nivel={nivel}
              aoMudar={atualizarPrefs}
              disponiveis={esportesDaPraia.map((s) => s.slug)}
            />
            {horaFoco && (
              <DadosDoDia hora={horaFoco} legenda={rotuloFoco} rotuloLista={`Condições em ${praia.nome}`} />
            )}
            {esporte && (
              <Link className="btn-alerta" to={`/conta?praia=${slug}&esporte=${esporte}`}>
                Criar alerta para {praia.nome}
              </Link>
            )}
          </div>

          <div className="hero-in__arte"><KiteHero /></div>

          {e && (
            <div className="hero-in__nota">
              <p className="hero-in__rotulo">{luz ? 'Agora' : 'Amanhã'}</p>
              <p className="nota-gigante" aria-label={`Nota ${heroNota ?? 'sem dados'} de 100`}>
                <span>{heroNota ?? '—'}</span><small>/100</small>
              </p>
              <span className="selo-hero" data-v={heroVeredito}>
                {VEREDITOS[heroVeredito]?.rotulo} para {nomeFrase}
              </span>
              {linhasHero.map((linha) => <p key={linha} className="hero-in__nota-linha">{linha}</p>)}
            </div>
          )}
        </div>
      </section>

      <div className="limite">
        {bloqueioAgora && (
          <p className="pr-alerta" role="alert">Condições bloqueadas agora por segurança: {bloqueioAgora}.</p>
        )}
        {detalhe.isError && !dados && (
          <div className="erro" role="alert" style={{ marginTop: 16 }}>
            <p>{detalhe.error.message}</p>
            <button type="button" className="botao" onClick={() => detalhe.refetch()}>Tentar de novo</button>
          </div>
        )}
      </div>

      <div className="limite pr-condicoes">
        <section className="pr-bussola" aria-labelledby="t-vento">
          <h2 id="t-vento">Vento {rotuloFoco}</h2>
          {previsao.isPending && <div className="esqueleto" style={{ width: '100%', height: 260 }} />}
          {previsao.isError && !previsao.data && (
            <>
              <p role="alert">{previsao.error.message}</p>
              <button type="button" className="botao" onClick={() => previsao.refetch()}>Tentar de novo</button>
            </>
          )}
          {previsao.data && (temVento ? (
            <BussolaVento
              graus={horaFoco.direcao_vento_graus}
              orientacaoCosta={previsao.data.praia.orientacao_costa_graus}
              ventoNos={horaFoco.vento_nos}
              rajadaNos={horaFoco.rajada_nos}
              relativa={horaFoco.direcao_relativa}
            />
          ) : (
            <p>Sem dado de vento para este horário.</p>
          ))}
        </section>

        <section className="pr-painel" aria-labelledby="t-janelas">
          <h2 id="t-janelas">Melhor janela</h2>
          {e ? (
            <>
              <LinhaJanela titulo="Hoje" dia={e.hoje} veredictos={dias[0] ? veredictosDoDia(linhasDoGrafico(dias[0].horas)) : null} />
              <LinhaJanela titulo="Amanhã" dia={e.amanha} veredictos={dias[1] ? veredictosDoDia(linhasDoGrafico(dias[1].horas)) : null} />
            </>
          ) : (
            <div className="esqueleto" style={{ height: 220 }} />
          )}
        </section>
      </div>

      {dias.length > 0 && (
        <section className="limite pr-secao" aria-labelledby="t-semana">
          <h2 id="t-semana">Próximos 7 dias</h2>
          <GradeSemana dias={dias} resumos={semana.data?.dias} aoEscolherDia={escolherDia} />
        </section>
      )}

      {dias.length > 0 && (
        <section className="limite pr-secao pr-fim" aria-labelledby="t-horas">
          <h2 id="t-horas">Hora a hora</h2>
          <SeletorDia dias={dias} indice={indiceDia} aoMudar={setDiaEscolhido} />

          <div className="pr-painel pr-regua">
            <div className="pr-secao__cab">
              <h3>Nota por hora</h3>
              <p>{textoDaRegua}</p>
            </div>
            <ReguaGrande
              linhas={lin}
              janela={janelaContorno}
              horaAgora={indiceDia === 0 ? horaFortaleza(new Date()) : null}
            />
          </div>

          <div className="graficos__grade">
            <GraficoHoras
              titulo="Vento e rajada"
              resumo={`Vento máx. ${txt(ventoMax, 'nós')}, rajada máx. ${txt(rajadaMax, 'nós')}`}
              dados={lin}
              series={S_VENTO}
              agora={agoraRotulo}
            />
            <GraficoHoras
              titulo="Ondas"
              resumo={`Altura máx. ${txt(ondaMax, 'm', 1)}, período máx. ${txt(periodoMax, 's', 1)}`}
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
              resumo={`Total do dia: ${num(chuvaTotal, 1)} mm, probabilidade máx. ${probMax ? `${num(probMax.valor)}% às ${probMax.rotulo}` : 'sem dado'}`}
              dados={lin}
              series={S_CHUVA}
              dominioDir={[0, 100]}
              agora={agoraRotulo}
            />
            <GraficoHoras
              titulo="Temperatura e UV"
              resumo={`Máx. ${txt(tempMax, '°C', 1)}, UV máx. ${uvMax ? `${num(uvMax.valor, 1)} às ${uvMax.rotulo}${uvMax.valor >= 8 ? ' (use protetor solar)' : ''}` : 'sem dado'}`}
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