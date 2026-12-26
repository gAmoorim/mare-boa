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

function Marca() {
  return (
    <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#19c3d6" />
      <path d="M14 6v15H7z" fill="#06223a" />
      <path d="M17 10c5 3 7 7 8 11H17z" fill="#fff" />
      <path d="M5 26c3-3 5-3 8 0s5 3 8 0 4-2 6 0" fill="none" stroke="#06223a" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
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
          <Link to="/" className="marca"><Marca />Maré Boa</Link>
          <nav className="nav" aria-label="Principal">
            <NavLink to="/" end>Início</NavLink>
            <NavLink to="/comparar">Comparar</NavLink>
            <NavLink to="/sobre">Sobre</NavLink>
          </nav>
          {usuario ? (
            <Link to="/conta" className="usuario">
              <span className="usuario__avatar" aria-hidden="true">{primeiroNome?.[0]?.toUpperCase() ?? 'C'}</span>
              <span className="usuario__nome">{primeiroNome}</span>
              <span className="so-leitor">Minha conta</span>
            </Link>
          ) : (
            <Link to="/entrar" className="entrar">Entrar</Link>
          )}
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