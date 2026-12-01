import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { copyFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Caminho do site no servidor do LabRisco/USP (build com `npm run build:usp`).
const USP_BASE = '/~milton.aguirre/'

// GitHub Pages não conhece as rotas do React Router (/disciplinas, /jogos).
// Copiar o index.html como 404.html faz o Pages servir o app nessas rotas,
// e o BrowserRouter renderiza a página correta.
function spaFallback() {
  let outDir = 'dist'
  return {
    name: 'spa-fallback-404',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      copyFileSync(resolve(outDir, 'index.html'), resolve(outDir, '404.html'))
    },
  }
}

// No Apache da USP, o 404.html não resolve as rotas: o .htaccess redireciona
// qualquer caminho que não seja um arquivo/pasta real para o index.html.
function apacheFallback(base) {
  let outDir = 'dist'
  return {
    name: 'spa-fallback-htaccess',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      writeFileSync(
        resolve(outDir, '.htaccess'),
        [
          'RewriteEngine On',
          `RewriteBase ${base}`,
          'RewriteCond %{REQUEST_FILENAME} !-f',
          'RewriteCond %{REQUEST_FILENAME} !-d',
          'RewriteRule . index.html [L]',
          '',
        ].join('\n'),
      )
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const usp = mode === 'usp'
  return {
    base: usp ? USP_BASE : '/',
    plugins: [react(), tailwindcss(), spaFallback(), usp && apacheFallback(USP_BASE)],
  }
})
