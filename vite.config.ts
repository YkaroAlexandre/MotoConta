import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // No GitHub Actions o site é publicado em /MotoConta/ (GitHub Pages);
  // localmente (dev/preview) continua na raiz.
  base: process.env.GITHUB_ACTIONS ? '/MotoConta/' : '/',
  server: { host: true },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png'],
      manifest: {
        name: 'MotoConta — Controle Financeiro',
        short_name: 'MotoConta',
        description:
          'Controle financeiro simples: lançamentos do dia, km e R$/km, entradas e saídas, parcelas, gastos fixos, poupança e relatórios.',
        lang: 'pt-BR',
        theme_color: '#022c22',
        background_color: '#020617',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '.',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
      },
    }),
  ],
})
