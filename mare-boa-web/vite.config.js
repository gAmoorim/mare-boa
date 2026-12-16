import react from '@vitejs/plugin-react'
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite'

// No `npm run preview`, usa os mesmos cabeçalhos do vercel.json
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'));
const cabecalhos = Object.fromEntries(
  vercel.headers.flatMap((regra) => regra.headers.map(({ key, value }) => [key, value])),
);
// No teste local, a API está em localhost:3000
if (cabecalhos['Content-Security-Policy']) {
  cabecalhos['Content-Security-Policy'] = cabecalhos['Content-Security-Policy'].replace(
    "connect-src 'self'",
    "connect-src 'self' http://localhost:3000",
  );
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  preview: { headers: cabecalhos },
})
