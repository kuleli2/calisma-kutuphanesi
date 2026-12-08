import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Varsayılan yayın yeri Firebase Hosting (kök "/").
// GitHub Pages önizlemesi için LISTEM_BASE=/calisma-kutuphanesi/listem/ verilir.
export default defineConfig({
  base: process.env.LISTEM_BASE ?? '/',
  server: { host: true },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg', 'icons/*.png', 'icons/*.svg'],
      manifest: {
        id: 'listem',
        name: 'Listem',
        short_name: 'Listem',
        description: 'Ailece paylaşılan hafta sonu alışveriş ve iş listesi.',
        lang: 'tr',
        dir: 'ltr',
        theme_color: '#0d0f11',
        background_color: '#0d0f11',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '.',
        scope: '.',
        categories: ['productivity', 'lifestyle'],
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
        // yazı tipleri: çevrimdışıyken de aynı görünüm
        runtimeCaching: [
          { urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\//, handler: 'StaleWhileRevalidate', options: { cacheName: 'yazi-tipleri', expiration: { maxEntries: 20 } } },
        ],
      },
    }),
  ],
});
