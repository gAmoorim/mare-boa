import { useEffect, useRef } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../contexto/AuthContext.jsx';

// A cada troca de página: volta ao topo e leva o foco ao conteúdo, para leitores de tela
function AoNavegar() {
  const { pathname } = useLocation();
  const anterior = useRef(pathname);

  useEffect(() => {
    if (anterior.current === pathname) return;
    anterior.current = pathname;
    window.scrollTo(0, 0);
    document.getElementById('conteudo')?.focus({ preventScroll: true });
  }, [pathname]);

  return null;
}

export default function Layout() {
  const { usuario } = useAuth();
  const primeiroNome = usuario?.nome?.split(' ')[0];

  function pular(ev) {
    ev.preventDefault();
    document.getElementById('conteudo')?.focus();
  }

  return (
    <div className="app">
      <AoNavegar />
      <a className="pular" href="#conteudo" onClick={pular}>Pular para o conteúdo</a>

      <header className="topo">
        <div className="topo__interno">
          <Link to="/" className="marca">
            <svg width="30" height="30" viewBox="0 0 30 30" fill="none" stroke="#ffc21a" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
              <path d="M2 12c4-5 8-5 13 0s9 5 13 0M2 21c4-5 8-5 13 0s9 5 13 0" />
            </svg>
            Maré Boa
          </Link>
          <nav className="nav" aria-label="Principal">
            <NavLink to="/" end>Praias</NavLink>
            <NavLink to="/comparar">Comparar</NavLink>
            {usuario
              ? <NavLink to="/conta">{primeiroNome ?? 'Conta'}</NavLink>
              : <NavLink to="/entrar">Entrar</NavLink>}
          </nav>
        </div>
      </header>

      <main id="conteudo" className="conteudo" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="rodape">
        <p>Informativo: as previsões podem errar e a decisão de entrar no mar é sempre sua.</p>
        <p>
          Dados meteorológicos: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> (CC BY 4.0).
          A maré é uma estimativa.
        </p>
        <p><Link to="/sobre">Como calculamos a nota</Link></p>
      </footer>
    </div>
  );
}