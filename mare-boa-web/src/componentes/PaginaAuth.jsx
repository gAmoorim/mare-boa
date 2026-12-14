import { useEffect, useRef } from 'react';

// Leva o foco ao título quando a tela abre, para leitores de tela anunciarem a mudança
export default function PaginaAuth({ titulo, subtitulo, children }) {
  const ref = useRef(null);

  useEffect(() => {
    document.title = `${titulo} · Maré Boa`;
    ref.current?.focus();
  }, [titulo]);

  return (
    <div className="limite auth">
      <div className="auth__cartao">
        <h1 ref={ref} tabIndex={-1}>{titulo}</h1>
        {subtitulo && <p className="auth__sub">{subtitulo}</p>}
        {children}
      </div>
    </div>
  );
}