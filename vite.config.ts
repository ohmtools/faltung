/// <reference types="vitest/config" />
import fs from 'node:fs'
import path from 'node:path'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const base = process.env.BASE_PATH ?? '/'

const APP_VERSION: string = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, 'package.json'), 'utf8'),
).version

export default defineConfig({
  base,
  define: {
    __APP_VERSION__: JSON.stringify(APP_VERSION),
  },
  plugins: [
    react(),
    tailwindcss(),
    babel({ presets: [reactCompilerPreset()] }),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg'],
      // Only the installation reads the manifest's icons, and it is online
      includeManifestIcons: false,
      manifest: {
        name: 'Faltung',
        short_name: 'Faltung',
        description: 'Interaktive Animation der Faltung zweier Funktionen – (f ∗ g)(t) = ∫ f(τ) · g(t − τ) dτ',
        lang: 'de',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'any',
        background_color: '#000000',
        theme_color: '#000000',
        categories: ['education', 'utilities'],
        // Without `maskable`, Android puts the icon on a white plate; the PNGs with `any` are for
        // browsers without SVG icons
        icons: [
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon-monochrome-512.png', sizes: '512x512', type: 'image/png', purpose: 'monochrome' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // Most of KaTeX's ~20 fonts (~250 KB) never appear: `runtimeCaching` keeps each on first
        // use. German and English never match the `unicode-range` of Geist's other scripts.
        globIgnores: [
          '**/KaTeX_*',
          '**/geist-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-*.woff2',
          '**/geist-mono-{cyrillic,cyrillic-ext,greek,greek-ext,vietnamese}-*.woff2',
          'apple-touch-icon.png',
          'icon-*.png',
          'logo.svg',
        ],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.includes('/assets/KaTeX_'),
            handler: 'CacheFirst',
            options: { cacheName: 'katex-fonts', expiration: { maxEntries: 40 } },
          },
        ],
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        // Large libraries in files of their own stay cached when the app updates
        codeSplitting: {
          groups: [
            { name: 'mathjs', test: /node_modules[\\/](mathjs|typed-function|complex\.js|fraction\.js|decimal\.js|javascript-natural-sort|seedrandom|escape-latex|tiny-emitter)[\\/]/ },
            { name: 'katex', test: /node_modules[\\/]katex[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'ui', test: /node_modules[\\/](@base-ui|@floating-ui|lucide-react)[\\/]/ },
          ],
        },
      },
    },
  },
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
  },
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
})
