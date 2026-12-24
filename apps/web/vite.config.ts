import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

/** GitHub Pages serves 404.html for unknown paths, so a copy of the app shell makes deep links work. */
function spaFallback(): Plugin {
  let outDir = ''
  return {
    name: 'spa-404-fallback',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      copyFileSync(resolve(outDir, 'index.html'), resolve(outDir, '404.html'))
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_')
  return {
    base: env.VITE_BASE || '/',
    plugins: [react(), ...(mode === 'pages' ? [spaFallback()] : [])],
    resolve: { dedupe: ['react', 'react-dom', 'three'] },
    server: { port: 5173, proxy: { '/api': 'http://localhost:3001' } },
  }
})
