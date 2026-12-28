#!/usr/bin/env node
// Static pages for a host without rewrites (GitHub Pages, D-101), written after `vite build`:
//   SITE_URL=https://<owner>.github.io/kids-games/ node scripts/write-static-pages.mjs [distDir]
// - one index.html per public route (`/`, jocuri/, jocuri/sarpele/, jocuri/clasament/, jocuri/misiuni/ and jocuri/profil/), so each answers 200 with its own title, description and
//   canonical instead of the 404 that Pages gives an unknown path (the games are being rebuilt: their pages come back
//   with them);
// - 404.html for everything else: the app too, but `noindex` and without a canonical;
// - robots.txt and sitemap.xml with absolute URLs; Open Graph and structured data on the indexable pages.
// The titles are the ones the app sets as it navigates (shell `seo.*`; ui/useDocumentTitle.ts).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const DIST = process.argv[2] ?? join(ROOT, 'dist');
const SITE = process.env.SITE_URL;
if (!SITE || !/^https?:\/\/[^\s]+\/$/.test(SITE)) {
  console.error('write-static-pages: SITE_URL must be an absolute URL ending in "/"'); process.exit(2);
}
const template = readFileSync(join(DIST, 'index.html'), 'utf8');
const locale = (ns) => JSON.parse(readFileSync(join(ROOT, `../../packages/i18n/src/locales/ro/${ns}.json`), 'utf8'));
const shell = locale('shell');
const common = locale('common');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** The inverse, for text read back out of an attribute of the built index.html (`&amp;` last, so `&amp;lt;` stays `&lt;`). */
const unesc = (s) => String(s).replace(/&quot;/g, '"').replace(/&#0*39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const meta = (html, re, value) => {
  if (!re.test(html)) throw new Error(`write-static-pages: ${re} not found in index.html`);
  // Replacements are functions throughout: in a replacement string `$&`, `$'` or `$\`` in the content would be expanded.
  return html.replace(re, (m) => m.replace(/content="[^"]*"/, () => `content="${esc(value)}"`));
};
const ogImage = existsSync(join(DIST, 'og/poiana.jpg')) ? `${SITE}og/poiana.jpg` : null;
const OG_ALT = 'Iepurașul Țup și ursul Martinel lângă titlul „Poiana: jocuri educative pentru copii de 3–10 ani”';

// Read out of an attribute, so it comes HTML-escaped: unescaped here, it is escaped once again wherever it is written
// (an attribute) and plain in the JSON-LD.
const HOME_DESC = unesc(/<meta name="description" content="([^"]*)"/.exec(template)?.[1] ?? '');
const website = { '@type': 'WebSite', '@id': `${SITE}#website`, url: SITE, name: 'Poiana', inLanguage: 'ro' };
const app = {
  '@type': 'WebApplication', '@id': `${SITE}#app`, name: 'Poiana', url: SITE, description: HOME_DESC,
  applicationCategory: 'EducationalApplication', operatingSystem: 'Web browser', inLanguage: ['ro', 'en'], isAccessibleForFree: true,
  audience: { '@type': 'EducationalAudience', educationalRole: 'student' }, typicalAgeRange: '3-10', isPartOf: { '@id': website['@id'] },
  ...(ogImage ? { image: ogImage } : {}),
};
const crumbs = (...items) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [['Poiana', SITE], ...items].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
});

/**
 * The games' own pages (D-143): one line per game, as games/registry.ts lists them (this script is plain Node and
 * cannot import it). `slug` is the game's segment of the address, `title` its Romanian name, `seo` the key of its
 * description in the shell catalogue.
 */
const GAME_PAGES = [
  { slug: 'sarpele', title: 'Șarpele', seo: 'snakeDescription' },
  { slug: 'autostrada', title: 'Autostrada', seo: 'highwayDescription' },
  { slug: 'racheta', title: 'Racheta', seo: 'rocketDescription' },
  { slug: 'dealuri', title: 'Dealuri', seo: 'hillsDescription' },
  { slug: 'bolidul', title: 'Bolidul', seo: 'jetDescription' },
  { slug: 'norisor', title: 'Norișor', seo: 'cloudDescription' },
  { slug: 'perechile', title: 'Perechile', seo: 'pairsDescription' },
  { slug: 'goana', title: 'Goana', seo: 'runnerDescription' },
  { slug: 'peticele', title: 'Peticele', seo: 'blocksDescription' },
  { slug: 'cosurile', title: 'Coșurile', seo: 'sortDescription' },
  { slug: 'zidul', title: 'Zidul', seo: 'bricksDescription' },
  { slug: 'cartitele', title: 'Cârtițele', seo: 'molesDescription' },
  { slug: 'culesul', title: 'Culesul', seo: 'catchDescription' },
  { slug: 'livada', title: 'Livada', seo: 'matchDescription' },
  { slug: 'turnul', title: 'Turnul', seo: 'stackDescription' },
  { slug: 'bulele', title: 'Bulele', seo: 'bubblesDescription' },
  { slug: 'baia', title: 'Baia', seo: 'careDescription' },
  { slug: 'camara', title: 'Cămara', seo: 'tidyDescription' },
  { slug: 'istetii', title: 'Isteții', seo: 'quizDescription' },
  { slug: 'paznicii', title: 'Paznicii Cerului', seo: 'guardiansDescription' },
  { slug: 'turnirul', title: 'Turnirul', seo: 'arenaDescription' },
  { slug: 'stropii', title: 'Poteca Stropilor', seo: 'splashDescription' },
  { slug: 'eroii', title: 'Eroii Poienii', seo: 'heroesDescription' },
  { slug: 'catesunt', title: 'Câte sunt?', seo: 'howManyDescription' },
  { slug: 'bucatele', title: 'Bucățele', seo: 'piecesDescription' },
  { slug: 'trosc', title: 'Trosc!', seo: 'snapDescription' },
  { slug: 'cuvintel', title: 'Cuvințel', seo: 'wordsDescription' },
];

/** @type {{ path: string, title: string, description: string, index: boolean, ld?: object[], body?: string }[]} */
const pages = [
  { path: '', title: common.app.title, description: HOME_DESC, index: true, ld: [website, app] },
  {
    path: 'jocuri/', title: shell.seo.games, description: shell.seo.gamesDescription, index: true,
    ld: [crumbs([shell.nav.games, `${SITE}jocuri/`])],
  },
  // a game's page; its title is the one the game's page sets (the game's own name)
  ...GAME_PAGES.map((g) => ({
    path: `jocuri/${g.slug}/`, title: shell.seo.game.replace('{{title}}', g.title), description: shell.seo[g.seo], index: true,
    ld: [crumbs([shell.nav.games, `${SITE}jocuri/`], [g.title, `${SITE}jocuri/${g.slug}/`])],
  })),
  // The league and the quests (D-128) show what this device keeps, so they answer 200 but stay out of the index.
  { path: 'jocuri/clasament/', title: shell.seo.league, description: shell.seo.leagueDescription, index: false },
  { path: 'jocuri/misiuni/', title: shell.seo.quests, description: shell.seo.questsDescription, index: false },
  // who plays on this device, and the adults' corner (screens/Family): nothing to find there from outside
  { path: 'cine/', title: 'Cine se joacă? · Poiana', description: HOME_DESC, index: false },
  { path: 'cine/nou/', title: 'Copil nou · Poiana', description: HOME_DESC, index: false },
  { path: 'cont/', title: 'Pentru adulți · Poiana', description: HOME_DESC, index: false },
  { path: 'jocuri/profil/', title: shell.seo.profile, description: shell.seo.profileDescription, index: false },
  // „În doi”: its words live with its screens (screens/Duo/card.ts), not in the start's own
  { path: 'jocuri/in-doi/', title: 'În doi', description: 'Doi copii, un singur ecran: jucați pe rând, împreună sau la întrecere.', index: false },
];
for (const p of pages) if (p.description.length > 160) console.warn(`write-static-pages: /${p.path} description is ${p.description.length} characters (over 160)`);

function render({ path, title, description, index, ld, body }) {
  let html = template.replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`);
  html = meta(html, /<meta name="description" content="[^"]*" \/>/, description);
  html = meta(html, /<meta property="og:title" content="[^"]*" \/>/, title);
  html = meta(html, /<meta property="og:description" content="[^"]*" \/>/, description);
  const url = SITE + path;
  const head = [
    // A page kept out of the index names no canonical URL of its own (noindex and a self canonical contradict).
    index ? `<link rel="canonical" href="${esc(url)}" />` : '<meta name="robots" content="noindex" />',
    index ? `<meta property="og:url" content="${esc(url)}" />` : '',
    ogImage ? `<meta property="og:image" content="${esc(ogImage)}" /><meta property="og:image:type" content="image/jpeg" />`
      + '<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />'
      + `<meta property="og:image:alt" content="${esc(OG_ALT)}" />`
      + `<meta name="twitter:image" content="${esc(ogImage)}" /><meta name="twitter:image:alt" content="${esc(OG_ALT)}" />` : '',
    // A data block, never executed; `<` is escaped so the JSON cannot close the element.
    ld ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld }).replace(/</g, '\\u003c')}</script>` : '',
  ].filter(Boolean).join('\n    ');
  html = html.replace('</head>', () => `    ${head}\n  </head>`);
  if (body) {
    if (!html.includes('<div id="root"></div>')) throw new Error('write-static-pages: <div id="root"></div> not found in index.html');
    html = html.replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
  }
  return html;
}

for (const page of pages) {
  const file = join(DIST, page.path, 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, render(page));
}
writeFileSync(join(DIST, '404.html'), render({ path: '', title: common.app.title, description: HOME_DESC, index: false }));
writeFileSync(join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
// No <lastmod>: the deploy date would claim every page changed at every deploy, which search engines learn to ignore.
writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
  pages.filter((p) => p.index).map((p) => `  <url><loc>${esc(SITE + p.path)}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`write-static-pages: ${pages.length} pages, 404.html, robots.txt, sitemap.xml for ${SITE}${ogImage ? ' (with og:image)' : ''}`);
