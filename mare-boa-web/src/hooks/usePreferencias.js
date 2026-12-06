import { useState, useCallback } from 'react';
import { ESPORTES, NIVEIS } from '../utils/veredito.js';

const CHAVE = 'mare-boa:preferencias';
const PADRAO = { esporte: 'kitesurf', nivel: 'intermediario' };

function ler() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    return {
      esporte: ESPORTES.some((e) => e.slug === salvo?.esporte) ? salvo.esporte : PADRAO.esporte,
      nivel: NIVEIS.some((n) => n.slug === salvo?.nivel) ? salvo.nivel : PADRAO.nivel,
    };
  } catch {
    return PADRAO;
  }
}

export function usePreferencias() {
  const [prefs, setPrefs] = useState(ler);

  const atualizar = useCallback((mudanca) => {
    setPrefs((atual) => {
      const novo = { ...atual, ...mudanca };
      try {
        localStorage.setItem(CHAVE, JSON.stringify(novo));
      } catch {
        // sem armazenamento: a escolha vale só nesta visita
      }
      return novo;
    });
  }, []);

  return [prefs, atualizar];
}