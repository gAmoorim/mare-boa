import { Routes, Route } from 'react-router-dom';
import Layout from './componentes/Layout.jsx';
import Home from './paginas/Home.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="*" element={<p>Página não encontrada.</p>} />
      </Route>
    </Routes>
  );
}