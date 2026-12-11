import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/**
 * Phase 19 §12: both languages build, every page loads with its language and alternates, links resolve,
 * axe finds no serious violation, and nothing is requested from another origin. No page carries a script.
 */
const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const SITEMAP = readFileSync(`${DIST}sitemap-0.xml`, 'utf8');
const PATHS = [...SITEMAP.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname);

test('the sitemap lists every page in both languages, each with its alternate', () => {
  expect(PATHS.sort()).toEqual([
    '/', '/confidentialitate/', '/en/', '/en/games/', '/en/parents/', '/en/privacy/', '/en/schools/', '/en/terms/',
    '/jocuri/', '/parinti/', '/scoli/', '/termeni/',
  ]);
  const urls = SITEMAP.split('<url>').slice(1);
  for (const u of urls) {
    expect(u).toMatch(/hreflang="ro"/);
    expect(u).toMatch(/hreflang="en"/);
  }
});

for (const path of PATHS) {
  test(`${path} loads, in its language, with nothing from another origin`, async ({ page, baseURL }) => {
    const foreign: string[] = [];
    page.on('request', (r) => { if (!r.url().startsWith(baseURL!) && !r.url().startsWith('data:')) foreign.push(r.url()); });
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    const lang = path.startsWith('/en/') ? 'en' : 'ro';
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('script')).toHaveCount(0);
    // the alternates point at a page in each language, and the language link goes to the other one
    const alternates = await page.locator('link[rel=alternate][hreflang]').evaluateAll((ls) => ls.map((l) => l.getAttribute('hreflang')));
    expect(alternates.sort()).toEqual(['en', 'ro', 'x-default']);
    const other = await page.locator('a.lang').getAttribute('href');
    expect(other?.startsWith('/en/')).toBe(lang === 'ro');
    await page.waitForLoadState('networkidle');
    expect(foreign).toEqual([]);
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  });
}

test('every internal link and image resolves', async ({ page, request }) => {
  const seen = new Set<string>();
  for (const path of [...PATHS, '/404.html']) {
    await page.goto(path);
    const targets = await page.evaluate(() => [
      ...[...document.querySelectorAll('a[href]')].map((a) => (a as HTMLAnchorElement).href),
      ...[...document.querySelectorAll('img[src], link[rel=icon], link[rel=stylesheet]')].map((e) => (e as HTMLImageElement).src || (e as HTMLLinkElement).href),
    ]);
    for (const t of targets) {
      const u = new URL(t);
      if (u.origin !== new URL(page.url()).origin) continue;
      u.hash = '';
      if (seen.has(u.href)) continue;
      seen.add(u.href);
      // The app is served elsewhere (PUBLIC_APP_URL); here it is only a link.
      if (u.pathname.startsWith('/app/')) continue;
      const r = await request.get(u.href);
      expect(r.status(), `${u.pathname} from ${path}`).toBe(200);
    }
  }
  expect(seen.size).toBeGreaterThan(20);
});

test('a legal slot shows the pending notice until approved text exists', async ({ page }) => {
  for (const path of ['/confidentialitate/', '/termeni/', '/en/privacy/', '/en/terms/']) {
    await page.goto(path);
    await expect(page.locator('[data-pending=true]')).toBeVisible();
  }
  await page.goto('/');
  await expect(page.locator('[data-slot=company]')).toBeVisible();
});

test('an unknown address answers 404 in both languages', async ({ page }) => {
  const r = await page.goto('/nu-exista/');
  expect(r?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Pagina nu există');
  await expect(page.locator('section[lang=en] h2')).toHaveText('This page does not exist');
});

test('no claim about learning outcomes, prices or plans', async ({ page }) => {
  for (const path of PATHS) {
    await page.goto(path);
    const text = (await page.locator('body').innerText()).toLowerCase();
    for (const word of ['lei', '€', 'preț', 'price', 'abonament', 'subscription', 'garant', 'guarantee', 'dovedit', 'proven', 'îmbunătățește', 'improves'])
      expect(text, `${word} on ${path}`).not.toContain(word);
  }
});

test('the skip link reaches the content', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop', 'keyboard on desktop');
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Sari la conținut' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});
