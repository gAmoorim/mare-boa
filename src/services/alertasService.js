const { enviarEmail } = require('./emailService');
const { resumirDia } = require('./janelaService');
const { queryListarAlertasAtivosParaEnvio } = require('../database/querys/queryAlertas');
const { queryListarNotasDaPraia } = require('../database/querys/queryNotas');
const { queryReservarEnvio, queryDesfazerEnvio } = require('../database/querys/queryEnviosAlerta');
const { inicioDoDiaFortaleza, horaLocalFortaleza, dataLocalFortaleza } = require('../utils/dataUtil');

const DIA_MS = 24 * 3600000;

const ROTULOS_VEREDITO = { otimo: 'Ótimo', bom: 'Bom', regular: 'Regular', fraco: 'Fraco', nao_recomendado: 'Não recomendado' };
const ROTULOS_SEGURANCA = {
  raio: 'risco de raios',
  vento_offshore_forte: 'vento offshore forte',
  rajadas_fortes: 'rajadas fortes',
  vento_acima_do_limite: 'vento acima do limite',
  onda_acima_do_limite: 'ondas acima do limite',
};

function montarEmail(alerta, candidatos) {
  const appUrl = process.env.APP_URL || 'http://localhost:5173';
  const apiUrl = process.env.API_URL || 'http://localhost:3000';

  const linhas = [
    `Olá, ${alerta.usuario_nome}!`,
    '',
    `Boas condições para ${alerta.esporte_nome} em ${alerta.praia_nome}:`,
    '',
  ];

  for (const { rotulo, resumo } of candidatos) {
    const { janela } = resumo;
    linhas.push(
      rotulo.charAt(0).toUpperCase() + rotulo.slice(1),
      `• Melhor janela: das ${horaLocalFortaleza(janela.inicio)}h às ${horaLocalFortaleza(janela.fim)}h`,
      `• Nota: ${janela.nota_media}/100 (${ROTULOS_VEREDITO[janela.veredito]})`,
    );
    if (resumo.alertas_seguranca.length > 0) {
      const motivos = resumo.alertas_seguranca.map((a) => ROTULOS_SEGURANCA[a] ?? a).join(', ');
      linhas.push(`• Atenção em outros horários do dia: ${motivos}`);
    }
    linhas.push('');
  }

  linhas.push(
    `Seu alerta: nota mínima ${alerta.nota_minima}, nível ${alerta.nivel}.`,
    `Ver detalhes: ${appUrl}/praias/${alerta.praia_slug}`,
    '',
    'Este aviso é informativo. As previsões podem errar e a decisão de entrar no mar é sempre sua.',
    '',
    `Para parar de receber este alerta: ${apiUrl}/alertas/descadastrar/${alerta.token_descadastro}`,
  );

  const primeiro = candidatos[0];
  const assunto = candidatos.length === 1
    ? `${alerta.praia_nome}: ${alerta.esporte_nome} com nota ${primeiro.resumo.janela.nota_media} ${primeiro.rotulo}, das ${horaLocalFortaleza(primeiro.resumo.janela.inicio)}h às ${horaLocalFortaleza(primeiro.resumo.janela.fim)}h`
    : `${alerta.praia_nome}: boas condições para ${alerta.esporte_nome} hoje e amanhã`;

  return { assunto, texto: linhas.join('\n') };
}

// Reserva cada dia antes de enviar: duas execuções ao mesmo tempo não duplicam o email
async function enviarAlerta(alerta, candidatos) {
  const reservas = [];
  const novos = [];

  for (const c of candidatos) {
    const id = await queryReservarEnvio({
      alerta_id: alerta.id,
      data_referencia: dataLocalFortaleza(c.inicio),
      nota_media: c.resumo.janela.nota_media,
      janela_inicio: c.resumo.janela.inicio,
      janela_fim: c.resumo.janela.fim,
    });
    if (id !== null) {
      reservas.push(id);
      novos.push(c);
    }
  }

  if (novos.length === 0) return 'ja_enviado';

  try {
    const { assunto, texto } = montarEmail(alerta, novos);
    await enviarEmail({ para: alerta.email, assunto, texto });
    return 'enviado';
  } catch (erro) {
    console.error(erro);
    for (const id of reservas) await queryDesfazerEnvio(id); // o próximo ciclo tenta de novo
    return 'falhou';
  }
}

async function processarAlertas() {
  const alertas = await queryListarAlertasAtivosParaEnvio();
  const resumo = { alertas_verificados: alertas.length, enviados: 0, ignorados: 0, falhas: 0 };
  if (alertas.length === 0) return resumo;

  const hoje = inicioDoDiaFortaleza();
  const amanha = new Date(hoje.getTime() + DIA_MS);
  const fim = new Date(hoje.getTime() + 2 * DIA_MS);
  const horaCheia = new Date();
  horaCheia.setUTCMinutes(0, 0, 0);

  const cacheNotas = new Map();
  const buscarNotas = async (a) => {
    const chave = `${a.praia_id}:${a.esporte_id}:${a.nivel}`;
    if (!cacheNotas.has(chave)) {
      cacheNotas.set(chave, await queryListarNotasDaPraia(a.praia_id, a.esporte_id, a.nivel, hoje, fim));
    }
    return cacheNotas.get(chave);
  };

  for (const alerta of alertas) {
    try {
      const notas = await buscarNotas(alerta);
      const dias = [
        { rotulo: 'hoje', inicio: hoje, aPartirDe: horaCheia, notas: notas.filter((n) => new Date(n.data_hora) < amanha) },
        { rotulo: 'amanhã', inicio: amanha, aPartirDe: null, notas: notas.filter((n) => new Date(n.data_hora) >= amanha) },
      ];

      const candidatos = [];
      for (const dia of dias) {
        const resumoDia = resumirDia(dia.notas, {
          aPartirDe: dia.aPartirDe,
          horaInicio: alerta.hora_inicio,
          horaFim: alerta.hora_fim,
        });

        if (resumoDia.janela && resumoDia.janela.nota_media >= alerta.nota_minima) {
          candidatos.push({ rotulo: dia.rotulo, inicio: dia.inicio, resumo: resumoDia });
        }
      }

      if (candidatos.length === 0) {
        resumo.ignorados++;
        continue;
      }

      const resultado = await enviarAlerta(alerta, candidatos);
      if (resultado === 'enviado') resumo.enviados++;
      else if (resultado === 'falhou') resumo.falhas++;
      else resumo.ignorados++;
    } catch (erro) {
      console.error(erro);
      resumo.falhas++;
    }
  }

  return resumo;
}

module.exports = { processarAlertas };