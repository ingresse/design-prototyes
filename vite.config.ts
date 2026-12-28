import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { iaLocal } from './ia-local/plugin'

export default defineConfig({
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
    // Só no `npm run dev`: /api/ia-local escreve a descrição do evento com um modelo grátis do OpenRouter, ou com o
    // `claude -p` logado nesta máquina se `VITE_IA_DO_CADASTRO=claude` (ver ia-local/plugin.ts).
    iaLocal(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },
  // statistics.js é CommonJS: força o pré-bundle determinístico pelo Vite
  // (evita o 504 "Outdated Optimize Dep" quando a dep é descoberta em runtime).
  optimizeDeps: {
    include: ['statistics.js'],
  },
  // O export para Figma (src/lib/figma-export) detecta os componentes do design
  // system lendo o `.name` da função na fiber do React. Em produção o esbuild
  // mangla esses nomes (Button → "e"), quebrando a detecção. keepNames preserva
  // os nomes de função/classe mesmo com minificação — sem isso o import na
  // Vercel cai em frames genéricos em vez de instâncias do DS.
  esbuild: {
    keepNames: true,
  },
})
