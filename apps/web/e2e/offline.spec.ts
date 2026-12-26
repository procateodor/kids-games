import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';

/**
 * Phase 9 (doc 13; doc 11 part A) against `vite preview`: after one online visit everything works with the network
 * off; no request ever leaves the origin; with the internet an opening is the newest version at once, and a page that
 * is open moves to it by itself when nothing is going on (D-279; until then the new version was offered and waited for a press).
 */
const LOCAL_CHROMIUM = process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium';
test.use({ serviceWorkers: 'allow', launchOptions: { ...(existsSync(LOCAL_CHROMIUM) ? { executablePath: LOCAL_CHROMIUM } : {}), args: ['--autoplay-policy=no-user-gesture-required'] } });
test.beforeEach(({ browserName }, info) => { test.skip(browserName !== 'chromium' || info.project.name !== 'desktop', 'service-worker tests run once, on desktop Chromium'); });

const welcomed = (page: Page) => page.addInitScript(() => {
  if (!localStorage.getItem('poiana.settings.v1')) localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true }, version: 1 }));
});

/** Records every request and every failure, and fails on any other origin. */
function watch(context: BrowserContext, origin: string) {
  const failed: string[] = [];
  const foreign: string[] = [];
  // A request cancelled by a navigation (net::ERR_ABORTED) is not a network failure; a cache miss while offline
  // fails with a network error, which is what this list is for.
  context.on('requestfailed', (r) => { const e = r.failure()?.errorText ?? ''; if (!e.includes('ERR_ABORTED')) failed.push(`${r.url()} ${e}`); });
  context.on('request', (r) => { const u = new URL(r.url()); if (!['http:', 'https:'].includes(u.protocol)) return; if (u.origin !== origin) foreign.push(r.url()); });
  return { failed, foreign };
}

async function installed(page: Page, at = '') {
  await page.goto(`${at}/jocuri`);
  await expect(page.getByTestId('offline-badge')).toHaveAttribute('data-state', 'ready', { timeout: 60_000 });
  await page.evaluate(() => navigator.serviceWorker.ready);
}

test('after one online visit, the app opens offline with no failed and no foreign request; a reload works offline', async ({ page, context, baseURL }) => {
  test.setTimeout(120_000);
  const log = watch(context, new URL(baseURL!).origin);
  await welcomed(page);
  await installed(page);
  await context.setOffline(true);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Bun venit în Poiana!' })).toBeVisible();
  await page.goto('/jocuri');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Jocuri' })).toBeVisible();
  // Every shared effect is served from the precache with the network off.
  const sfx = ['tap', 'open', 'close', 'start', 'hint', 'retry', 'success', 'confetti', 'sticker', 'pick', 'return'];
  const statuses = await page.evaluate((names) => Promise.all(names.map((n) => fetch(`/audio/sfx/shared/${n}.mp3`).then((r) => r.status, () => 0))), sfx);
  expect(statuses).toEqual(sfx.map(() => 200));
  expect(log.failed).toEqual([]);
  expect(log.foreign).toEqual([]);
  await context.setOffline(false);
});

const on = (page: Page) => page.evaluate(() => document.querySelector<HTMLMetaElement>('meta[name="poiana-build"]')!.content);
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
/**
 * A host of its own with a copy of the build, so that what is published on it, and what goes wrong with it, does not
 * reach the pages of the other tests: they stand on the preview server.
 */
async function hosting() {
  const root = mkdtempSync(join(tmpdir(), 'poiana-host-'));
  cpSync(join(import.meta.dirname, '../dist'), root, { recursive: true });
  const files = ['index.html', 'offline.json'].map((f) => join(root, f));
  // (the loading picture that scripts/prerender-hero.mjs leaves in the published page)
  writeFileSync(files[0]!, readFileSync(files[0]!, 'utf8').replace('<div id="root">', '<div class="boot" data-first style="display:none"></div><div id="root">'));
  const was = files.map((f) => readFileSync(f, 'utf8'));
  const { build } = JSON.parse(was[1]!) as { build: string };
  let fault: 'foreign' | 'silent' | null = null;
  const server: Server = createServer((req, res) => {
    if (fault === 'silent') return;                    // (a Wi-Fi with nothing behind it)
    if (fault === 'foreign') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end('<!doctype html><html><h1>Hotel Wi-Fi</h1></html>'); return; }
    const path = decodeURIComponent(new URL(req.url!, 'http://x').pathname);
    const file = extname(path) && existsSync(join(root, path)) ? path : extname(path) ? null : 'index.html';
    res.writeHead(file ? 200 : 404, { 'Content-Type': TYPES[extname(file ?? '')] ?? 'text/plain', 'Cache-Control': 'max-age=600' });
    res.end(file ? readFileSync(join(root, file)) : 'nothing here');
  });
  await new Promise<void>((done) => { server.listen(0, 'localhost', done); });
  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}`,
    /** A later build of the same files: another name in the page and in the list. */
    publish: (hours: number) => {
      const name = new Date(Date.parse(build) + hours * 3_600_000).toISOString();
      files.forEach((f, i) => writeFileSync(f, was[i]!.replace(build, name)));
      return name;
    },
    fault: (f: typeof fault) => { fault = f; },
    close: () => { server.closeAllConnections(); server.close(); rmSync(root, { recursive: true, force: true }); },
  };
}

test('with the internet, an opening is the newest version at once, with the settings intact; a foreign answer or none changes nothing', async ({ page, context }) => {
  test.setTimeout(120_000);
  await welcomed(page);
  const host = await hosting();
  try {
    await installed(page, host.url);
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    const settings = await page.evaluate(() => localStorage.getItem('poiana.settings.v1'));
    expect(settings).toBeTruthy();
    const next = host.publish(1);
    const opens = async (as: string) => {
      await page.goto(`${host.url}/jocuri`);
      await expect(page.getByRole('heading', { name: 'Jocuri' })).toBeVisible();
      expect(await on(page)).toBe(as);
    };
    await opens(next);
    await expect(page.getByRole('button', { name: 'Actualizează' })).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('poiana.settings.v1'))).toBe(settings);
    host.publish(2);
    for (const fault of ['foreign', 'silent'] as const) { host.fault(fault); await opens(next); }
    await context.setOffline(true);
    await opens(next);
    await context.setOffline(false);
    host.fault(null);
    await opens(host.publish(3));
  } finally {
    host.close();
  }
});

test('an open page moves to a new version by itself: not in a game, but once nothing is going on', async ({ page }) => {
  test.setTimeout(120_000);
  await welcomed(page);
  const host = await hosting();
  try {
    await installed(page, host.url);
    await page.goto(`${host.url}/joaca/sarpele/nivel/u1-1`);
    await expect(page.locator('[data-game]').first()).toBeVisible();
    const first = await on(page);
    const next = host.publish(1);
    const front = () => page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
    const kept = () => page.evaluate(async () => (await (await caches.open('poiana-app-v1')).keys()).map((r) => r.url).filter((u) => u.includes('index.html')).join());
    await expect.poll(async () => { await front(); return kept(); }, { timeout: 30_000, intervals: [2000] }).toContain(next);
    await page.waitForTimeout(6000);
    expect(await on(page)).toBe(first);
    // out of the game: some seconds later the page is the new version, in the same place
    await page.evaluate(() => { history.pushState({ idx: 1 }, '', '/jocuri/misiuni'); window.dispatchEvent(new PopStateEvent('popstate', { state: history.state })); });
    await expect.poll(() => on(page).catch(() => ''), { timeout: 30_000 }).toBe(next);
    await expect(page).toHaveURL(/\/jocuri\/misiuni$/);
    await expect(page.locator('h1').first()).toBeVisible();
  } finally {
    host.close();
  }
});

test('?sw=off unregisters the worker, empties the caches and keeps the settings', async ({ page }) => {
  await welcomed(page);
  await installed(page);
  const settings = await page.evaluate(async () => { await caches.open('marker'); return localStorage.getItem('poiana.settings.v1'); });
  const scriptBefore = await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.scriptURL);
  expect(scriptBefore).toContain('/sw.js');
  await page.goto('/jocuri?sw=off');
  await expect(page).toHaveURL(/\/jocuri$/);
  await expect(page.getByRole('heading', { name: 'Jocuri' })).toBeVisible();
  expect(await page.evaluate(async () => (await caches.keys()).includes('marker'))).toBe(false);
  expect(await page.evaluate(() => localStorage.getItem('poiana.settings.v1'))).toBe(settings);
});
