import { useCallback, useState } from 'react';

// A posição fica só em memória: não é enviada, nem gravada
export function useLocalizacao() {
  const [estado, setEstado] = useState({ status: 'inativa', ponto: null });

  const pedir = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setEstado({ status: 'indisponivel', ponto: null });
      return;
    }
    setEstado((e) => ({ ...e, status: 'buscando' }));
    navigator.geolocation.getCurrentPosition(
      (pos) => setEstado({ status: 'ok', ponto: { lat: pos.coords.latitude, lon: pos.coords.longitude } }),
      (erro) => setEstado({ status: erro.code === 1 ? 'negada' : 'indisponivel', ponto: null }),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    );
  }, []);

  const limpar = useCallback(() => setEstado({ status: 'inativa', ponto: null }), []);

  return { ...estado, pedir, limpar };
}