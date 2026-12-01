import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);
const { generate: generateBrandIcons } = require('./scripts/generate-pwa-icons.cjs');

const brandIconGenerator = {
  name: 'gbaigbance-brand-icon-generator',
  enforce: 'pre',
  async buildStart() {
    await generateBrandIcons(path.join(__dirname, 'public'));
  },
};

export default defineConfig({
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  plugins: [
    brandIconGenerator,
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['favicon.ico', 'favicon-32x32.png', 'apple-touch-icon.png', 'apple-touch-icon-dark.png', 'icon.svg', 'icon-dark.svg'],
      manifest: {
        id: '/',
        name: "Gbaigbance — L'événementiel africain",
        short_name: 'Gbaigbance',
        description: 'Découvrez, réservez et participez aux meilleurs événements en Afrique de l’Ouest.',
        theme_color: '#FFFFFF',
        background_color: '#F8F5FF',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        categories: ['events', 'entertainment', 'music', 'lifestyle'],
        icons: [
          {
            src: '/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        // En mode prompt, le worker attend updateSW(true) avant de prendre le contrôle.
        skipWaiting: false,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        // Exclure les chunks lourds/secondaires (stats, télémétrie, WebGPU, espace organisateur) du précache initial
        globIgnores: [
          '**/recharts-vendor-*.js',
          '**/sentry-vendor-*.js',
          '**/dist-*.js',
          '**/gpu-*.js',
          '**/OrganizerDashboardScreen-*.js',
          '**/CreateEventWizardScreen-*.js',
          '**/EditEventScreen-*.js',
          '**/preview/**',
          '**/wasm/**',
        ],
        navigateFallbackDenylist: [/^\/rest\/v1/, /^\/auth\/v1/, /^\/storage\/v1/, /^\/api/],
        runtimeCaching: [
          {
            // Mise en cache à la demande des chunks JS/CSS différés (hashés par Vite)
            urlPattern: /\/assets\/.*\.(?:js|css)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gba-lazy-assets',
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/images\.unsplash\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'unsplash-images-cache',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/images\.pexels\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'pexels-images-cache',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/storage\/v1\/object\/public\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'gba-images',
              expiration: {
                maxEntries: 80,
                maxAgeSeconds: 60 * 60 * 24 * 14,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
        type: 'module',
      },
    }),
  ],
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      react: path.resolve(__dirname, './node_modules/react'),
      'react-dom': path.resolve(__dirname, './node_modules/react-dom'),
    },
    dedupe: ['react', 'react-dom', 'react-router', 'react-router-dom'],
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router', 'react-router-dom', 'motion/react'],
    exclude: ['lucide-react'],
  },
  build: {
    sourcemap: process.env.NODE_ENV === 'development' ? true : 'hidden',
    rolldownOptions: {
      checks: {
        pluginTimings: false,
      },
      output: {
        sourcemapExcludeSources: false,
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /[\\/]node_modules[\\/](react|react-dom|scheduler|react-is)[\\/]/ },
            { name: 'supabase-vendor', test: /[\\/]node_modules[\\/]@supabase[\\/]/ },
            { name: 'recharts-vendor', test: /[\\/]node_modules[\\/](recharts|victory-vendor|redux|react-redux|@reduxjs)[\\/]/ },
            { name: 'motion-vendor', test: /[\\/]node_modules[\\/](motion|framer-motion)[\\/]/ },
            { name: 'sentry-vendor', test: /[\\/]node_modules[\\/]@sentry[\\/]/ },
            { name: 'icons-vendor', test: /[\\/]node_modules[\\/]lucide-react[\\/]/ },
          ],
        },
      },
    },
  },
});
 