#!/usr/bin/env node
// Pre-renders the landing's hero into dist/index.html, so the first paint needs only the HTML and the CSS, not the
// JavaScript bundle (largest contentful paint on phones; D-101). For the GitHub Pages build, after write-static-pages:
//   VITE_BASE=/kids-games/ node scripts/prerender-hero.mjs [distDir]
// It serves dist with `vite preview`, opens / in Chromium as a first-time visitor and copies the hero as rendered.
// A gate script hides the copy unless this is the landing for a first-time visitor in Romanian without reduced
// motion (the only case where the app shows this hero first); React replaces it on mount and Hero.tsx carries its
// entrance on from the same moment. The route pages and 404.html are written before this and do not get the copy.
// The gate is an inline script, so this suits hosts without a Content-Security-Policy (GitHub Pages) only.
// With the same browser it also photographs the sharing card
// (dist/og/poiana.jpg, 1200 × 630): the hero as the app draws it, without its controls (`data-og-hide` in Hero.tsx).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { preview } from 'vite';
import { chromium } from '@playwright/test';

const ROOT = join(import.meta.dirname, '..');
const DIST = process.argv[2] ?? join(ROOT, 'dist');
const server = await preview({ root: ROOT, logLevel: 'warn', build: { outDir: DIST }, preview: { port: 4199, strictPort: false, host: '127.0.0.1' } });
const base = server.config.base;
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
let snapshot;
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.locator('#welcome-title').waitFor();
  await page.evaluate(() => document.fonts.ready);
  snapshot = await page.evaluate(() => {
    const hero = document.getElementById('welcome-title').closest('section');
    // The landing built on @poiana/ui (D-127) has its bar outside the hero, under the [data-landing] root: the copy
    // takes the root (for its attributes), the bar and the hero, so nothing moves when React replaces it.
    const root = hero.closest('[data-landing]');
    const shell = (root ?? hero.parentElement).cloneNode(false); // the landing's root, for its custom properties
    const bar = root?.querySelector('[data-landing-header]');
    if (bar) shell.append(bar.cloneNode(true));
    const copy = hero.cloneNode(true);
    for (const el of copy.querySelectorAll('[data-m]')) for (const p of ['translate', 'scale', 'opacity']) el.style.removeProperty(p);
    shell.id = 'prerender';
    // The copy's buttons and links do nothing until React replaces it: inert keeps focus and clicks out of it (D-101).
    shell.setAttribute('inert', '');
    shell.append(copy);
    return shell.outerHTML;
  });
  await photographCard();
} finally {
  await browser.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}

/**
 * The sharing card: the hero at 1200 × 630 in the light theme, at rest (reduced motion: no entrance half-way), with the
 * logo, the headline, the line under it and Țup and Martinel, but none of its controls (tabs, theme and language pills,
 * the button, the motion switch). A failure keeps the card from public/og and only warns.
 */
async function photographCard() {
  try {
    const card = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce', colorScheme: 'light' });
    await card.goto(url, { waitUntil: 'networkidle' });
    await card.locator('#welcome-title').waitFor();
    await card.evaluate(() => document.fonts.ready);
    await card.addStyleTag({ content: '[data-og-hide="keep"]{visibility:hidden!important}[data-og-hide="drop"]{display:none!important}' });
    await card.waitForTimeout(400);
    await card.screenshot({ path: join(DIST, 'og/poiana.jpg'), type: 'jpeg', quality: 85, clip: { x: 0, y: 0, width: 1200, height: 630 } });
    await card.close();
    console.log('prerender-hero: og/poiana.jpg photographed');
  } catch (e) {
    console.warn(`prerender-hero: the sharing card was not photographed (${e?.message ?? e}); og/poiana.jpg stays as in public/`);
  }
}

// (whose settings: the child who plays on this device now, as src/design/theme-init.js reads it)
const gate = `(function(){var d=document.documentElement,s={},w='';try{w=JSON.parse(localStorage.getItem('poiana.who.v1')).now||''}catch(e){}`
  + `try{s=JSON.parse(localStorage.getItem('poiana.settings.v1'+(w&&'@'+w))||'{}').state||{}}catch(e){}`
  + `var rm=s.reducedMotion==='on'||(s.reducedMotion!=='off'&&window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);`
  + `if(location.pathname===${JSON.stringify(base)}&&!s.welcomed&&s.locale!=='en'&&!s.classroomMode&&!rm){window.__poianaPrerender=performance.now()}`
  + `else d.setAttribute('data-prerender','off')})()`;
const file = join(DIST, 'index.html');
let html = readFileSync(file, 'utf8');
// With the copy on screen the bundle is not needed for the first paint, and on a slow line it would share the
// bandwidth with the stylesheet and fonts the copy needs. So it is requested once the browser reports the first
// contentful paint as shown, plus a moment for the fonts' repaint (2 s at most, for browsers without paint timing);
// without the copy, at once.
const entry = /<script type="module" crossorigin src="([^"]+)"><\/script>\n?/.exec(html);
if (!entry) { console.error('prerender-hero: the module script was not found'); process.exit(1); }
html = html.replace(entry[0], '');
const loader = `(function(){function go(){var s=document.createElement('script');s.type='module';s.crossOrigin='';s.src=${JSON.stringify(entry[1])};`
  + `document.head.appendChild(s)}if(window.__poianaPrerender===undefined)return go();var done=0,t=setTimeout(once,2000);`
  + `function once(){if(!done){done=1;clearTimeout(t);go()}}try{new PerformanceObserver(function(l,o){`
  + `if(l.getEntriesByName('first-contentful-paint').length){o.disconnect();setTimeout(once,250)}}).observe({type:'paint',buffered:true})}catch(e){}})()`;
// The stylesheet is inlined on this page: the copy then paints from the HTML alone, without a render-blocking request
// (about 23 kB gzip more HTML; measured first paint 0.73 s → 0.24 s on a slow phone line; D-101). Its url()s are
// root-absolute, so they resolve the same from here. The route pages keep the external, cached file.
const sheet = /<link rel="stylesheet" crossorigin href="([^"]+)">/.exec(html);
if (!sheet) { console.error('prerender-hero: the stylesheet link was not found'); process.exit(1); }
const css = readFileSync(join(DIST, sheet[1].slice(base.length)), 'utf8');
if (css.includes('</style')) { console.error('prerender-hero: the stylesheet cannot be inlined'); process.exit(1); }
// Function replacements: in a replacement string, `$&`, `$'` or `$\`` inside the stylesheet or the snapshot would be expanded.
html = html.replace(sheet[0], '');
const empty = '<div id="root"></div>';
if (!html.includes(empty)) { console.error('prerender-hero: <div id="root"></div> not found (already pre-rendered?)'); process.exit(1); }
// The loading picture first (src/design/boot.css), painted while the rules after it are still on their way.
writeFileSync(file, html.replace(empty, () => `<script>${gate}</script>\n    <div class="boot" data-first></div>\n    <style>${css}</style>\n    <div id="root">${snapshot}</div>\n    <script>${loader}</script>`));
console.log(`prerender-hero: ${(snapshot.length / 1024).toFixed(0)} kB of hero in index.html (base ${base})`);
