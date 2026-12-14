import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/cliente.js';
import { ESPORTES, NIVEIS } from '../../utils/veredito.js';
import Campo from '../Campo.jsx';
import CampoSelect from '../CampoSelect.jsx';

const INICIOS = Array.from({ length: 12 }, (_, i) => 5 + i); // 5h a 16h
const FINS = Array.from({ length: 12 }, (_, i) => 7 + i); // 7h a 18h
const opcoesHora = (lista) => lista.map((h) => ({ valor: h, rotulo: `${h}h` }));

export default function FormAlerta({ modo, titulo, inicial, aoSalvar, aoCancelar }) {
  const editando = modo === 'editar';
  const [esporte, setEsporte] = useState(inicial.esporte ?? 'kitesurf');
  const [praia, setPraia] = useState(inicial.praia ?? '');
  const [nivel, setNivel] = useState(inicial.nivel ?? 'intermediario');
  const [nota, setNota] = useState(String(inicial.nota_minima ?? 70));
  const [inicio, setInicio] = useState(String(inicial.hora_inicio ?? 5));
  const [fim, setFim] = useState(String(inicial.hora_fim ?? 18));
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  // Mesma consulta da Home: só aparecem as praias que têm o esporte escolhido
  const praias = useQuery({
    queryKey: ['praias', esporte, 'intermediario'],
    queryFn: () => api(`/praias?esporte=${esporte}`),
    enabled: !editando,
  });
  const opcoesPraia = [...(praias.data?.praias ?? [])]
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
    .map((p) => ({ valor: p.slug, rotulo: p.nome }));

  async function enviar(ev) {
    ev.preventDefault();
    const dados = {
      nivel,
      nota_minima: Number(nota),
      hora_inicio: Number(inicio),
      hora_fim: Number(fim),
    };

    if (!editando && !praia) return setErro('Escolha a praia');
    if (nota.trim() === '' || !Number.isInteger(dados.nota_minima) || dados.nota_minima < 0 || dados.nota_minima > 100) {
      return setErro('A nota mínima deve ser um número inteiro de 0 a 100');
    }
    if (dados.hora_fim - dados.hora_inicio < 2) {
      return setErro('O horário final precisa ser pelo menos 2 horas depois do inicial');
    }

    setErro('');
    setOcupado(true);
    try {
      await aoSalvar(editando ? dados : { ...dados, praia, esporte });
    } catch (e) {
      setErro(e.message);
      setOcupado(false);
    }
  }

  return (
    <form className="alerta__form" onSubmit={enviar} noValidate>
      <h3>{titulo}</h3>

      {!editando && (
        <>
          <CampoSelect
            rotulo="Esporte"
            valor={esporte}
            aoMudar={(v) => { setEsporte(v); setPraia(''); }}
            opcoes={ESPORTES.map((e) => ({ valor: e.slug, rotulo: e.nome }))}
          />
          <CampoSelect
            rotulo="Praia"
            valor={praia}
            aoMudar={setPraia}
            opcoes={opcoesPraia}
            vazio={praias.isPending ? 'Carregando…' : 'Escolha a praia'}
          />
        </>
      )}

      <CampoSelect
        rotulo="Seu nível"
        valor={nivel}
        aoMudar={setNivel}
        opcoes={NIVEIS.map((n) => ({ valor: n.slug, rotulo: n.nome }))}
      />
      <Campo
        rotulo="Nota mínima"
        tipo="number"
        valor={nota}
        aoMudar={setNota}
        min={0}
        max={100}
        step={1}
        inputMode="numeric"
        ajuda="Você recebe o aviso quando a melhor janela do dia tiver nota igual ou maior que esta. 65 equivale a «Bom» e 80 a «Ótimo»."
      />

      <div className="duas-colunas">
        <CampoSelect rotulo="Das" valor={inicio} aoMudar={setInicio} opcoes={opcoesHora(INICIOS)} />
        <CampoSelect rotulo="Até as" valor={fim} aoMudar={setFim} opcoes={opcoesHora(FINS)} />
      </div>

      {erro && <p className="auth__erro" role="alert">{erro}</p>}

      <div className="acoes">
        <button type="submit" className="btn btn--cheio" disabled={ocupado}>
          {ocupado ? 'Salvando…' : editando ? 'Salvar alterações' : 'Criar alerta'}
        </button>
        <button type="button" className="btn" onClick={aoCancelar} disabled={ocupado}>Cancelar</button>
      </div>
    </form>
  );
}