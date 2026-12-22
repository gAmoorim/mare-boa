import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

// No `npm run preview`, usa os mesmos cabeçalhos do vercel.json
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'));
const cabecalhos = Object.fromEntries(
  vercel.headers.flatMap((regra) => regra.headers.map(({ key, value }) => [key, value])),
);

// A API fica em /api, no mesmo endereço do site: o cookie de sessão é do mesmo site
const proxy = {
  '/api': {
    target: 'http://localhost:3000',
    rewrite: (caminho) => caminho.replace(/^\/api/, ''),
  },
};

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy, headers: cabecalhos },
});