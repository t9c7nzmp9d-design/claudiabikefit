/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// Für GitHub Pages: BASE=/<repo-name>/ npm run build
const base = process.env.BASE ?? './';

export default defineConfig({
  base,
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon.svg', 'mediapipe/wasm/*'],
      manifest: {
        name: 'BikeFit – Bike-Fitting in Eigenregie',
        short_name: 'BikeFit',
        description: 'Bike-Fitting im Browser: Rechner, Foto- und Videoanalyse. Alle Daten bleiben auf dem Gerät.',
        lang: 'de',
        display: 'standalone',
        orientation: 'any',
        background_color: '#0f1115',
        theme_color: '#0f1115',
        start_url: '.',
        scope: '.',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        // WASM von MediaPipe ist ~14 MB und wird vorab gecacht (offline-fähig).
        globPatterns: ['**/*.{js,css,html,svg,png,wasm,webmanifest}'],
        maximumFileSizeToCacheInBytes: 40 * 1024 * 1024,
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            // Das Posenmodell wird einmalig von Google geladen und danach aus dem Cache bedient.
            urlPattern: /^https:\/\/storage\.googleapis\.com\/mediapipe-models\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'bikefit-modell',
              expiration: { maxEntries: 4 },
              cacheableResponse: { statuses: [0, 200] }
            }
          }
        ]
      }
    })
  ],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node'
  }
});
