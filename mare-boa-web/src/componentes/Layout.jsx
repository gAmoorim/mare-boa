import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';

function ScrollAoTopo() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function Layout() {
  return (
    <div className="app">
      <ScrollAoTopo />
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
          </nav>
        </div>
      </header>

      <main className="conteudo">
        <Outlet />
      </main>

      <footer className="rodape">
        <p>Informativo: as previsões podem errar e a decisão de entrar no mar é sempre sua.</p>
        <p>
          Dados meteorológicos: <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> (CC BY 4.0).
          A maré é uma estimativa.
        </p>
      </footer>
    </div>
  );
}