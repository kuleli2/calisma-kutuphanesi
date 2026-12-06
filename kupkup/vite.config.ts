import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages serves this repo at /<repo>/ and this game lives in the kupkup/ folder.
// Override with KUPKUP_BASE (e.g. "/" for another host).
const PAGES_BASE = '/calisma-kutuphanesi/kupkup/';

export default defineConfig(({ command }) => ({
  base: process.env.KUPKUP_BASE ?? (command === 'build' ? PAGES_BASE : '/'),
  worker: { format: 'es' },
  build: { target: 'es2020', chunkSizeWarningLimit: 900 },
  server: { host: true },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'KüpKüp',
        short_name: 'KüpKüp',
        description: 'Bloklardan dünyalar kur, keşfet, eğlen!',
        lang: 'tr',
        theme_color: '#ff6b6b',
        background_color: '#8fd3ff',
        display: 'fullscreen',
        orientation: 'landscape',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
}));
