import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import browserslist from 'browserslist';
import { browserslistToTargets } from 'lightningcss';
import { fileURLToPath } from 'node:url';
import { themeInit } from './build/themeInit.ts';
import { bootScreen } from './build/bootScreen.ts';
import { noInjectedStyles } from './build/noInjectedStyles.ts';
import { ourBrowsers } from './build/ourBrowsers.ts';
import { uiSourcesOf } from './build/uiSources.ts';
import { GAME_KIT, LOOK_PICKER, PANEL_ICONS, PLAYER, worldOf, PLAY_KIT, kitFiles } from './build/kitChunk.ts';
import { pageStrings } from './build/pageStrings.ts';

// Keep in sync with .browserslistrc and doc 03 §2.
// The floor is the component library's (Tailwind v4's own), which the app has stood on since it adopted the library (D-160).
const BROWSERS = ['chrome >= 111', 'edge >= 111', 'firefox >= 128', 'safari >= 16.4', 'ios_saf >= 16.4'];
const ESBUILD_STYLE_TARGETS = ['chrome111', 'edge111', 'firefox128', 'safari16.4'];
const PLATFORM = process.env.VITE_PLATFORM === 'on' ? 'on' : 'off';
// The path the app is served under: `/` everywhere except a host that serves it from a sub-path, such as GitHub
// Pages for a project repository (`/kids-games/`, set by the Pages build in .github/workflows/ci.yml). Always with both slashes.
const BASE = `/${(process.env.VITE_BASE ?? '').replace(/^\/+|\/+$/g, '')}/`.replace('//', '/');
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/*
 * The stylesheets of the lazy screens in two files instead of one per chunk (D-102 budgets). Gzip compresses each file on
 * its own, so some thirty small sheets cost about a third more than the same rules together, and the service worker
 * precaches every one of them anyway (doc 11 §A.2). The CSS modules (their class maps and their rules) of the screens,
 * the shell and the shared UI go into `app-styles`; those of the play route, the engine kit, the engines and the shared
 * art into `play-styles`. What the first bundle imports stays in it, so the landing's first paint is unchanged; the
 * landing's own lazy pictures keep their chunk.
 */
const initialModules = new Set<string>();
const STYLE_MODULE = /[\\/]src[\\/][^?]*\.module\.css$/;
const PLAY_STYLE = /[\\/]src[\\/](engine-kit|engines|art|dev)[\\/]|[\\/]screens[\\/]Play\.module\.css$/;
const lazyStyle = (id: string) => STYLE_MODULE.test(id) && !initialModules.has(id);

export default defineConfig({
  base: BASE,
  define: {
    __APP_BUILD__: JSON.stringify(new Date().toISOString()),
    __APP_RELEASE__: JSON.stringify(process.env.APP_RELEASE ?? 'dev'),
    'import.meta.env.VITE_PLATFORM': JSON.stringify(PLATFORM),
    // A literal, so the development tools' lazy chunks (FPS meter, reach overlay) drop out of builds made without them.
    'import.meta.env.VITE_DEV_TOOLS': JSON.stringify(process.env.VITE_DEV_TOOLS ?? ''),
  },
  plugins: [
    noInjectedStyles(),
    pageStrings(),
    react(),
    // @poiana/ui (D-127): compiles src/design/ui.css, the library without Tailwind's global reset; other sheets pass through
    uiSourcesOf(PLATFORM === 'on'),
    tailwindcss(),
    ourBrowsers(),
    {
      // The modules the entry imports statically, at the end of the build phase, for the style groups above.
      name: 'poiana-initial-modules',
      apply: 'build',
      buildEnd() {
        initialModules.clear();
        const stack = [...this.getModuleIds()].filter((id) => this.getModuleInfo(id)?.isEntry);
        while (stack.length) {
          const id = stack.pop()!;
          if (initialModules.has(id)) continue;
          initialModules.add(id);
          stack.push(...(this.getModuleInfo(id)?.importedIds ?? []));
        }
      },
    },
    // The two Latin font files are preloaded from the HTML itself, so they download with the bundle instead of after it
    // has run (main.tsx keeps its runtime preload for the dev server, where this hook has no bundle; D-101).
    {
      name: 'poiana-font-preload',
      transformIndexHtml: {
        order: 'post',
        handler: (_html, ctx) => Object.values(ctx.bundle ?? {})
          .filter((a) => /(baloo-2|nunito)-latin-wght-normal-.*\.woff2$/.test(a.fileName))
          .map((a) => ({ tag: 'link', injectTo: 'head' as const,
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: BASE + a.fileName, crossorigin: '' } })),
      },
    },
    themeInit(fileURLToPath(new URL('./src/design/theme-init.js', import.meta.url))),
    bootScreen(fileURLToPath(new URL('./src/design/boot.css', import.meta.url))),
    // Doc 11 §A.2: everything is precached (audio included) except the English voice; a new version waits for the
    // app to apply it on a shell screen (A.3), so a class never sees a reload in the middle of a level.
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,                          // registration is done by useRegisterSW (useOfflineStatus.ts)
      includeAssets: ['icons/favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        id: BASE,
        name: 'Poiana',
        short_name: 'Poiana',
        description: 'Jocuri educative pentru copii de 3–10 ani, de la grădiniță la clasa a III-a. Acasă sau pe tabla interactivă, fără reclame.',
        lang: 'ro',
        dir: 'ltr',
        start_url: `${BASE}jocuri/`,             // the icon opens the games: a child pressed „Intră în poiană” again every day (D-262)
        scope: BASE,
        display: 'fullscreen',
        display_override: ['fullscreen', 'standalone'],
        theme_color: '#58CC02',                     // the brand green of the leaf logo (D-127)
        background_color: '#FFF9EE',
        categories: ['education', 'kids'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // the favicon's link carries ?v=N (index.html): the precached file still answers it
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^v$/],
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,json,mp3}'],
        // The English voice is outside the precache and has its own runtime cache (doc 09 §3.8, §6.3).
        // The back office's chunk is never precached (Phase 19): it reaches only the devices of staff who open it.
        globIgnores: ['og/**', 'audio/voice/en/**', 'audio/sfx/PLACEHOLDERS.json', 'csp.json', '.vite/**', 'assets/admin-*', 'assets/reporting-*'],
        runtimeCaching: [{
          // A RegExp, not a function: the worker's routes are serialised into sw.js and cannot read BASE. Unanchored,
          // Workbox matches it on same-origin requests only (a cross-origin match would have to start at index 0).
          urlPattern: new RegExp(escapeRe(`${BASE}audio/voice/en/`)),
          handler: 'CacheFirst',
          options: { cacheName: 'poiana-voice-en-v1' },
        }],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: `${BASE}index.html`,
        navigateFallbackDenylist: ['api/', 'audio/', 'icons/'].map((d) => new RegExp(`^${escapeRe(BASE + d)}`)),
        cleanupOutdatedCaches: true,
        // The Workbox runtime inside sw.js, not a separate workbox-*.js: the browser's update check re-fetches a worker's
        // imported scripts, and offline that fetch failed (harmless, but a failed request on every offline reload).
        inlineWorkboxRuntime: true,
        clientsClaim: false,                          // with 'prompt', the new worker must not take over mid-game
        skipWaiting: false,
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // not pre-bundled, so build/noInjectedStyles patches them in dev too and the preview matches the build (D-117)
  optimizeDeps: { exclude: ['sonner', 'vaul', 'number-flow', '@number-flow/react'] },
  css: {
    transformer: 'lightningcss',
    lightningcss: {
      targets: browserslistToTargets(browserslist(BROWSERS)),
      // `[local]_[hash]` (D-102 budgets): the file name in every class repeated across the CSS and the class maps in
      // the JavaScript cost about 2.4 kB gzip of CSS alone; the hash is per file, so names stay unique.
      cssModules: { pattern: '[local]_[hash]' },
    },
  },
  build: {
    target: ESBUILD_STYLE_TARGETS,
    cssTarget: ESBUILD_STYLE_TARGETS,
    cssMinify: 'lightningcss',
    manifest: true,
    rolldownOptions: {
      treeshake: { moduleSideEffects: [{ test: LOOK_PICKER, sideEffects: false }] },
      output: {
        codeSplitting: {
          groups: [
            { name: 'play-styles', test: (id: string) => lazyStyle(id) && PLAY_STYLE.test(id), includeDependenciesRecursively: false },
            { name: 'app-styles', test: lazyStyle, includeDependenciesRecursively: false },
            { name: 'play-kit', test: kitFiles(PLAY_KIT), includeDependenciesRecursively: false },
            { name: 'kit', test: kitFiles(GAME_KIT), includeDependenciesRecursively: false },
            { name: 'player', test: PLAYER, includeDependenciesRecursively: false },
            { name: 'panel-icons', test: PANEL_ICONS, includeDependenciesRecursively: false },
            { name: (id: string) => worldOf(id), test: (id: string) => worldOf(id) !== null, includeDependenciesRecursively: false },
            // With groups, the automatic chunking would cut the first bundle into a score of shared chunks; it stays one.
            { name: 'index', tags: ['$initial'] },
          ],
        },
      },
    },
  },
  // Doc 16 §1: in development the API runs beside Vite and is reached at the same origin through this proxy, so
  // cookies and the origin guard behave as in production. `npm run dev` at the root starts both.
  server: { proxy: { '/api': { target: process.env.API_DEV_URL ?? 'http://localhost:8787', changeOrigin: false } } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    // (a screen test plays whole rounds: five seconds are enough alone, not beside other work on the same machine, D-204)
    testTimeout: 20_000,
    // Doc 14 §2: thresholds per area; view code is covered by e2e and stories instead.
    coverage: {
      provider: 'v8',
      include: ['src/platform/**'],
      exclude: ['**/__tests__/**', '**/*.test.*', '**/__fixtures__/**', '**/*.stories.*', '**/*.d.ts'],
      reporter: ['text-summary', 'json-summary'],
      thresholds: {
        'src/platform/**': { lines: 85 },
      },
    },
  },
});
