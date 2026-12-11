// The public site (doc 22 §9): static HTML in two languages, Romanian at `/`, English at `/en/`.
// No client JavaScript and no third-party request: every page is plain HTML and CSS.
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { PAGES } from './src/lib/pages.ts';

// The production domain is not decided yet (DECISIONS D-094); the build takes it from SITE_URL.
const site = process.env.SITE_URL ?? 'https://poiana.example';

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'never' },
  i18n: {
    defaultLocale: 'ro',
    locales: ['ro', 'en'],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404'),
      // The two languages use different slugs (/jocuri/ and /en/games/), so pair them from PAGES.
      serialize(item) {
        const path = new URL(item.url).pathname;
        const pair = Object.values(PAGES).find((p) => p.ro === path || p.en === path);
        if (pair) item.links = (['ro', 'en']).map((lang) => ({ lang, url: new URL(pair[lang], site).href }));
        return item;
      },
    }),
  ],
  devToolbar: { enabled: false },
  server: { port: 4321 },
});
