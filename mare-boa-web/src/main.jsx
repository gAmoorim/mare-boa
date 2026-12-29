import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './estilos/tokens.css';
import './estilos/base.css';
import './estilos/comum.css';
import App from './App.jsx';
import ErroGeral from './componentes/ErroGeral.jsx';
import { AuthProvider } from './contexto/AuthContext.jsx';

// 5 minutos de cache, igual ao s-maxage das respostas da API
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 5 * 60 * 1000, retry: 1 } },
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <ErroGeral>
            <App />
          </ErroGeral>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);