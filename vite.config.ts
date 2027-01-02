import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

// https://vite.dev/config/
export default defineConfig({
  // Use relative base for GitHub Pages via VITE_BASE_PATH=/Monologue/, '/' for Tauri
  base: process.env.VITE_BASE_PATH ?? '/',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'pwa-192.png', 'pwa-512.png'],
      manifest: {
        name: 'Monologue',
        short_name: 'Monologue',
        description:
          'Offline-first self-analysis chat with two customizable voices and centered Meta-Notes.',
        theme_color: '#faf9f6',
        background_color: '#faf9f6',
        display: 'standalone',
        start_url: '.',
        icons: [
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        // Cache only the lightweight app shell — skip large desktop ONNX/WASM binaries on mobile
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        globIgnores: ['**/models/**', '**/ort-wasm*', '**/*.wasm'],
      },
    }),
  ],
  clearScreen: false,
  optimizeDeps: {
    exclude: ['@huggingface/transformers', 'onnxruntime-web'],
  },
  server: {
    strictPort: true,
    watch: {
      ignored: ['**/src-tauri/**'],
    },
  },
})
