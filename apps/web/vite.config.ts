import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import browserslist from 'browserslist';
import { browserslistToTargets } from 'lightningcss';
import { fileURLToPath } from 'node:url';
import { themeInit } from './build/themeInit.ts';

// Keep in sync with .browserslistrc and doc 03 §2.
const BROWSERS = ['chrome >= 109', 'edge >= 109', 'firefox >= 115', 'safari >= 15.6', 'ios_saf >= 15.6'];
const ESBUILD_STYLE_TARGETS = ['chrome109', 'edge109', 'firefox115', 'safari15.6'];
const PLATFORM = process.env.VITE_PLATFORM === 'on' ? 'on' : 'off';

export default defineConfig({
  define: {
    __APP_BUILD__: JSON.stringify(new Date().toISOString()),
    __APP_RELEASE__: JSON.stringify(process.env.APP_RELEASE ?? 'dev'),
    'import.meta.env.VITE_PLATFORM': JSON.stringify(PLATFORM),
  },
  plugins: [
    react(),
    themeInit(fileURLToPath(new URL('./src/design/theme-init.js', import.meta.url))),
    // Minimal on purpose until Phase 9: doc 11 §A.2 owns the full PWA and Workbox options.
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['audio/**/*.mp3', 'icons/*'],
      manifest: {
        name: 'Poiana', short_name: 'Poiana', lang: 'ro',
        display: 'fullscreen', orientation: 'landscape', start_url: '/',
        theme_color: '#6B4DE6', background_color: '#FFF9EE', icons: [],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,json,mp3}'],
        // The English voice is outside the precache and has its own runtime cache (doc 09 §3.8, §6.3).
        globIgnores: ['audio/voice/en/**', 'audio/sfx/PLACEHOLDERS.json'],
        runtimeCaching: [{
          urlPattern: ({ url }) => url.pathname.startsWith('/audio/voice/en/'),
          handler: 'CacheFirst',
          options: { cacheName: 'poiana-voice-en-v1' },
        }],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  css: {
    transformer: 'lightningcss',
    lightningcss: {
      targets: browserslistToTargets(browserslist(BROWSERS)),
      cssModules: { pattern: '[name]_[local]_[hash]' },
    },
  },
  build: {
    target: ESBUILD_STYLE_TARGETS,
    cssTarget: ESBUILD_STYLE_TARGETS,
    cssMinify: 'lightningcss',
    manifest: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
  },
});
