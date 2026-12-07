export default function SeletorDia({ dias, indice, aoMudar }) {
  return (
    <div className="dias" role="group" aria-label="Dia">
      {dias.map((d, i) => (
        <button key={d.chave} type="button" className="dia" aria-pressed={i === indice} onClick={() => aoMudar(i)}>
          {d.rotulo}
        </button>
      ))}
    </div>
  );
}