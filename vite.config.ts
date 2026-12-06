import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves the app from /<repo>/
const base = process.env.BASE_PATH ?? '/muscle-quiz/'

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Muscle Quiz',
        short_name: 'Muscles',
        description: 'Learn gym muscles with spaced repetition',
        theme_color: '#0b0b0f',
        background_color: '#0b0b0f',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Take control on first install (offline right away); later updates still
        // wait and are activated from the Home screen (src/lib/pwa.ts).
        clientsClaim: true,
        // Everything, including the 3D model (content-hashed), is precached so
        // the app works offline after the first visit. The runtime rule is a
        // fallback for any .glb not in the precache manifest.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,glb}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.endsWith('.glb'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'models',
              expiration: { maxEntries: 4 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: [
      { find: '@', replacement: path.resolve(import.meta.dirname, './src') },
      // One copy of three: addons import 'three', the app uses 'three/webgpu'.
      { find: /^three$/, replacement: 'three/webgpu' },
    ],
  },
  assetsInclude: ['**/*.glb'],
  build: { chunkSizeWarningLimit: 1500 },
})
