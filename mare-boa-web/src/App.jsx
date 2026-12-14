import { Routes, Route } from 'react-router-dom';
import Layout from './componentes/Layout.jsx';
import RotaProtegida from './componentes/RotaProtegida.jsx';
import Home from './paginas/Home.jsx';
import Praia from './paginas/Praia.jsx';
import Comparar from './paginas/Comparar.jsx';
import Entrar from './paginas/Entrar.jsx';
import CriarConta from './paginas/CriarConta.jsx';
import Codigo from './paginas/Codigo.jsx';
import RecuperarSenha from './paginas/RecuperarSenha.jsx';
import Conta from './paginas/Conta.jsx';
import Sobre from './paginas/Sobre.jsx';
import NaoEncontrada from './paginas/NaoEncontrada.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="praia/:slug" element={<Praia />} />
        <Route path="comparar" element={<Comparar />} />
        <Route path="sobre" element={<Sobre />} />
        <Route path="entrar" element={<Entrar />} />
        <Route path="criar-conta" element={<CriarConta />} />
        <Route path="verificar-email" element={<Codigo modo="email" />} />
        <Route path="codigo-google" element={<Codigo modo="google" />} />
        <Route path="recuperar-senha" element={<RecuperarSenha />} />
        <Route path="conta" element={<RotaProtegida><Conta /></RotaProtegida>} />
        <Route path="*" element={<NaoEncontrada />} />
      </Route>
    </Routes>
  );
}