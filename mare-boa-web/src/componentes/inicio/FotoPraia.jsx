import { useState } from 'react';
import { MIDIA } from '../../dados/midiaPraias.js';
import Ilustracao from './Ilustracao.jsx';

// Decorativa: o nome da praia está ao lado, por isso o alt fica vazio
export default function FotoPraia({ slug }) {
  const midia = MIDIA[slug];
  const [falhou, setFalhou] = useState(false);

  return (
    <span className="foto">
      {midia?.foto && !falhou ? (
        <img src={midia.foto} alt="" loading="lazy" decoding="async" width="96" height="64" onError={() => setFalhou(true)} />
      ) : (
        <Ilustracao tipo={midia?.tipo ?? 'duna'} />
      )}
    </span>
  );
}