#!/usr/bin/env node
// Static pages for a host without rewrites (GitHub Pages, D-101), written after `vite build`:
//   SITE_URL=https://<owner>.github.io/kids-games/ node scripts/write-static-pages.mjs [distDir]
// - one index.html per public route (jocuri/, jocuri/<game>/, album/, progres/), so each answers 200 with its own
//   title, description and canonical instead of the 404 that Pages gives an unknown path;
// - the catalogue and each game page carry their text in #root (title, tagline, description, classroom ideas, links to
//   the other games): the same words the app shows, readable without JavaScript; createRoot replaces it on mount;
// - 404.html for everything else: the app too, but `noindex` and without a canonical;
// - robots.txt and sitemap.xml with absolute URLs; Open Graph and structured data on the indexable pages.
// The titles are the ones the app sets as it navigates (shell `seo.*`, games' `seo`; ui/useDocumentTitle.ts).
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const DIST = process.argv[2] ?? join(ROOT, 'dist');
const SITE = process.env.SITE_URL;
if (!SITE || !/^https?:\/\/[^\s]+\/$/.test(SITE)) {
  console.error('write-static-pages: SITE_URL must be an absolute URL ending in "/"'); process.exit(2);
}
/** Where the site is served on its host (`/kids-games/` on Pages), for the links inside the pages. */
const BASE = new URL(SITE).pathname;
const template = readFileSync(join(DIST, 'index.html'), 'utf8');
const locale = (ns) => JSON.parse(readFileSync(join(ROOT, `../../packages/i18n/src/locales/ro/${ns}.json`), 'utf8'));
const shell = locale('shell');
const common = locale('common');
const details = locale('details');
const library = locale('library');
const games = readdirSync(join(ROOT, 'src/content/games')).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(readFileSync(join(ROOT, 'src/content/games', f), 'utf8'))).sort((a, b) => a.order - b.order);
const levels = JSON.parse(readFileSync(join(ROOT, 'src/content/levels/index.generated.json'), 'utf8'));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** The inverse, for text read back out of an attribute of the built index.html (`&amp;` last, so `&amp;lt;` stays `&lt;`). */
const unesc = (s) => String(s).replace(/&quot;/g, '"').replace(/&#0*39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const clip = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);
/** i18next's `{{name}}` placeholders, for the few strings read here. */
const fill = (s, vars) => s.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => vars[k] ?? '');
/** A Romanian count with its plural form (one, few: 2–19, other: 20 and up, „de”). */
const count = (forms, n) => fill(forms[n === 1 ? '_one' : n % 100 >= 1 && n % 100 <= 19 ? '_few' : '_other'], { count: n });
const plural = (key) => ({ _one: common.count[`${key}_one`], _few: common.count[`${key}_few`], _other: common.count[`${key}_other`] });
const meta = (html, re, value) => {
  if (!re.test(html)) throw new Error(`write-static-pages: ${re} not found in index.html`);
  // Replacements are functions throughout: in a replacement string `$&`, `$'` or `$\`` in the content would be expanded.
  return html.replace(re, (m) => m.replace(/content="[^"]*"/, () => `content="${esc(value)}"`));
};
const ogImage = existsSync(join(DIST, 'og/poiana.jpg')) ? `${SITE}og/poiana.jpg` : null;
const OG_ALT = 'Iepurașul Țup și ursul Martinel lângă titlul „Poiana: jocuri educative pentru copii de 3–10 ani”';

const GRADES = ['prescolar-3-5', 'prescolar-5-6', 'clasa-pregatitoare', 'clasa-1', 'clasa-2', 'clasa-3', 'clasa-4'];
const gradesOf = (id) => {
  const used = new Set(levels.filter((l) => l.gameId === id).flatMap((l) => l.grades));
  return GRADES.filter((g) => used.has(g)).map((g) => common.grade[g]);
};
/** "3-10" from the game's age bands. */
const ageRange = (g) => {
  const ends = g.bands.flatMap((b) => b.ageBand.split('-').map(Number));
  return `${Math.min(...ends)}-${Math.max(...ends)}`;
};
const gameTitle = (g) => g.seo?.title.ro ?? fill(shell.seo.game, { title: g.title.ro });
const gameDescription = (g) => g.seo?.description.ro ?? clip(g.description.ro, 160);
const gameUrl = (g) => `${SITE}jocuri/${g.id}/`;
const gameHref = (g) => `${BASE}jocuri/${g.id}/`;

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

// ---------- the pages' visible text (no JavaScript needed; plain, styled only by the app's base stylesheet) ----------
const WRAP = 'max-width:48rem;margin:0 auto;padding:1.5rem 1.25rem 3rem;line-height:1.5';
const gameList = (list) => `<ul>${list.map((g) => `<li><a href="${esc(gameHref(g))}">${esc(g.title.ro)}</a>: ${esc(g.tagline.ro)}</li>`).join('')}</ul>`;
const catalogueBody = () => `<main style="${WRAP}">`
  + `<p>${esc(library.overline)}</p><h1>${esc(library.title)}</h1>`
  + `<p>${esc(fill(library.count, { games: count(plural('game'), games.length), levels: count(plural('level'), levels.length) }))}</p>`
  + gameList(games)
  + `<p><a href="${esc(BASE)}album/">${esc(shell.welcome.albumTitle)}</a>: ${esc(shell.welcome.albumTagline)}</p></main>`;
const gameBody = (g) => `<main style="${WRAP}">`
  + `<p><a href="${esc(BASE)}jocuri/">${esc(details.back)}</a></p>`
  + `<h1>${esc(g.title.ro)}</h1><p>${esc(g.tagline.ro)}</p>`
  + `<h2>${esc(details.about)}</h2><p>${esc(g.description.ro)}</p>`
  + `<p>${g.bands.map((b) => esc(`${common.age[b.ageBand]}: ${b.label.ro}`)).join(' · ')}</p>`
  + (g.classroomIdeas.length ? `<h2>${esc(details.ideas)}</h2><ol>${g.classroomIdeas.map((i) => `<li>${esc(i.ro)}</li>`).join('')}</ol>` : '')
  + `<h2>${esc(shell.seo.otherGames)}</h2>${gameList(games.filter((o) => o.id !== g.id))}</main>`;

/** @type {{ path: string, title: string, description: string, index: boolean, ld?: object[], body?: string }[]} */
const pages = [
  { path: '', title: common.app.title, description: HOME_DESC, index: true, ld: [website, app] },
  {
    path: 'jocuri/', title: shell.seo.games, description: shell.seo.gamesDescription, index: true, body: catalogueBody(),
    ld: [{
      '@type': 'CollectionPage', '@id': `${SITE}jocuri/`, url: `${SITE}jocuri/`, name: shell.seo.games, description: shell.seo.gamesDescription,
      inLanguage: 'ro', isPartOf: { '@id': website['@id'] },
      mainEntity: { '@type': 'ItemList', itemListElement: games.map((g, i) => ({ '@type': 'ListItem', position: i + 1, url: gameUrl(g), name: g.title.ro })) },
    }, crumbs([library.title, `${SITE}jocuri/`])],
  },
  ...games.map((g) => ({
    path: `jocuri/${g.id}/`, title: gameTitle(g), index: true, description: gameDescription(g), body: gameBody(g),
    ld: [{
      '@type': 'LearningResource', '@id': `${gameUrl(g)}#game`, name: g.title.ro, description: g.description.ro, url: gameUrl(g),
      inLanguage: ['ro', 'en'], isAccessibleForFree: true, learningResourceType: 'game', typicalAgeRange: ageRange(g),
      educationalLevel: gradesOf(g.id), ...(ogImage ? { image: ogImage } : {}), isPartOf: { '@id': website['@id'] },
    }, crumbs([library.title, `${SITE}jocuri/`], [g.title.ro, gameUrl(g)])],
  })),
  { path: 'album/', title: shell.seo.album, description: shell.welcome.albumTagline, index: false },
  { path: 'progres/', title: shell.seo.progress, description: HOME_DESC, index: false },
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
