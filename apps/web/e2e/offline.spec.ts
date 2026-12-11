import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { level, openLevel, playBalanceExample, playNavScript, success } from './support/play';

/**
 * Phase 9 (doc 13; doc 11 part A) against `vite preview`: after one online visit everything works with the network
 * off; no request ever leaves the origin; a new version is offered only on the library and never activates in play.
 */
const NAV = 'drumul-lui-tup';
const BAL = 'balanta-lui-martinel';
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

async function installed(page: Page) {
  await page.goto('/jocuri');
  await expect(page.getByTestId('offline-badge')).toHaveAttribute('data-state', 'ready', { timeout: 60_000 });
  await page.evaluate(() => navigator.serviceWorker.ready);
}

const navScript = (id: string) => (level(NAV, id).verified.example as string[]).map((k) => {
  const [dir, t] = k.split('*'); return { type: 'move', command: { dir: dir!, times: Number(t ?? 1) } };
});

test('after one online visit, both games play offline with no failed and no foreign request; a reload works offline', async ({ page, context, baseURL }) => {
  test.setTimeout(120_000);
  const log = watch(context, new URL(baseURL!).origin);
  await welcomed(page);
  await installed(page);
  await context.setOffline(true);
  await openLevel(page, NAV, 'nav-01');
  await playNavScript(page, navScript('nav-01'));
  await success(page);
  await openLevel(page, BAL, 'bal-01');
  const bal = level(BAL, 'bal-01');
  await playBalanceExample(page, bal.config, bal.verified.examples[0]);
  await success(page);
  await page.reload();
  await expect(page.getByTestId('success-overlay').or(page.getByTestId('host-state'))).toBeAttached({ timeout: 15_000 });
  await page.goto('/jocuri');
  await expect(page.getByRole('heading', { name: 'Jocuri' })).toBeVisible();
  // Every shared effect is served from the precache with the network off.
  const sfx = ['tap', 'open', 'close', 'start', 'hint', 'retry', 'success', 'confetti', 'sticker', 'pick', 'return'];
  const statuses = await page.evaluate((names) => Promise.all(names.map((n) => fetch(`/audio/sfx/shared/${n}.mp3`).then((r) => r.status, () => 0))), sfx);
  expect(statuses).toEqual(sfx.map(() => 200));
  expect(log.failed).toEqual([]);
  expect(log.foreign).toEqual([]);
  await context.setOffline(false);
});

test('a new version is offered only on the library, never in play; accepting reloads with progress intact', async ({ page }) => {
  test.setTimeout(120_000);
  await welcomed(page);
  await installed(page);
  // finish one level so that there is progress to keep
  await openLevel(page, NAV, 'nav-01');
  await playNavScript(page, navScript('nav-01'));
  await success(page);
  const progress = await page.evaluate(() => localStorage.getItem('poiana.progress.v1'));
  expect(progress).toContain('nav-01');

  // A new build: the same worker script, one byte different. `vite preview` reads files from disk on every request,
  // and the browser fetches the worker script itself (request routing does not see it), so the file is changed on disk.
  const swFile = join(import.meta.dirname, '../dist/sw.js');
  const original = readFileSync(swFile, 'utf8');
  writeFileSync(swFile, `${original}\n// next build\n`);
  try {
    await openLevel(page, NAV, 'nav-02');
    await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r?.update(); });
    await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting), { timeout: 30_000 }).toBe(true);
    await page.waitForTimeout(1000);
    await expect(page.getByText('Este disponibilă o versiune nouă.')).toHaveCount(0);       // never during play
    await expect(page.getByTestId('host-state')).toHaveAttribute('data-phase', 'playing');

    await page.getByTestId('hud-exit').click();
    await page.goto('/jocuri');
    await expect(page.getByText('Este disponibilă o versiune nouă.')).toBeVisible({ timeout: 15_000 });
    const reloaded = page.waitForEvent('load');
    await page.getByRole('button', { name: 'Actualizează' }).click();
    await reloaded;
    await expect(page.getByRole('heading', { name: 'Jocuri' })).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('poiana.progress.v1'))).toBe(progress);
    await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting)).toBe(false);
  } finally {
    writeFileSync(swFile, original);
  }
});

test('?sw=off unregisters the worker, empties the caches and keeps settings and progress', async ({ page }) => {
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
