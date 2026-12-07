import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages bu depoyu /<depo>/ altında yayınlar; uygulama kelime-kutusu/ klasöründe.
// Başka bir yerde yayınlamak için KELIME_BASE ile değiştir (ör. "/").
const PAGES_BASE = '/calisma-kutuphanesi/kelime-kutusu/';

export default defineConfig(({ command, isPreview }) => ({
  base: process.env.KELIME_BASE ?? (command === 'build' || isPreview ? PAGES_BASE : '/'),
  build: { target: 'es2020' },
  server: { host: true },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icons/*.png'],
      manifest: {
        name: 'Kelime Kutusu',
        short_name: 'Kelime Kutusu',
        description: 'Salla, kartlar dökülsün! Türkçe–İngilizce–Almanca kelime öğren.',
        lang: 'tr',
        theme_color: '#7b68ee',
        background_color: '#fff6e5',
        display: 'standalone',
        orientation: 'any',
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
