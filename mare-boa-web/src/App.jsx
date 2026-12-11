import { Routes, Route } from 'react-router-dom';
import Layout from './componentes/Layout.jsx';
import Home from './paginas/Home.jsx';
import Praia from './paginas/Praia.jsx';
import Comparar from './paginas/Comparar.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="praia/:slug" element={<Praia />} />
        <Route path="comparar" element={<Comparar />} />
        <Route path="*" element={<p className="limite">Página não encontrada.</p>} />
      </Route>
    </Routes>
  );
}