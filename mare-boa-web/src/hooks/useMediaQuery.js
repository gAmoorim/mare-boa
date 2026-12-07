import { useEffect, useState } from 'react';

export function useMediaQuery(consulta) {
  const [casa, setCasa] = useState(() => window.matchMedia(consulta).matches);

  useEffect(() => {
    const m = window.matchMedia(consulta);
    const ouvir = () => setCasa(m.matches);
    m.addEventListener('change', ouvir);
    ouvir();
    return () => m.removeEventListener('change', ouvir);
  }, [consulta]);

  return casa;
}