import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexto/AuthContext.jsx';

export default function RotaProtegida({ children }) {
  const { usuario, verificando } = useAuth();
  const local = useLocation();

  if (verificando) return <p className="limite" style={{ paddingTop: 24 }}>Carregando…</p>;
  if (!usuario) return <Navigate to="/entrar" replace state={{ de: local.pathname + local.search }} />;
  return children;
}