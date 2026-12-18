import { test, expect } from '@playwright/test';
import { act, openLevel, success } from './support/play';

/**
 * doc 14 §2, „Privacy”: across every screen and a played level, no request goes to another origin, no cookie is
 * set, and storage holds only the keys of doc 11 §A.7 (games-only build: settings, progress, the offline marker and
 * at most one `.corrupt` copy of each store). sessionStorage stays empty. Desktop only.
 */
test.skip(() => test.info().project.name !== 'desktop', 'privacy runs on the desktop project');

const ALLOWED = new Set(['poiana.settings.v1', 'poiana.progress.v1', 'poiana.offline.v1', 'poiana.album.v1', 'poiana.progression.v1', 'poiana.settings.v1.corrupt', 'poiana.progress.v1.corrupt']);

test('every screen and a played level: own origin only, no cookies, documented storage keys only', async ({ page, context, baseURL }) => {
  test.setTimeout(90_000);
  const origin = new URL(baseURL!).origin;
  const foreign: string[] = [];
  context.on('request', (r) => { const u = new URL(r.url()); if (['http:', 'https:'].includes(u.protocol) && u.origin !== origin) foreign.push(r.url()); });

  await page.goto('/');
  await page.getByRole('button', { name: 'Intră în poiană' }).click();
  for (const path of ['/jocuri', '/jocuri/drumul-lui-tup', '/jocuri/balanta-lui-martinel', '/album', '/progres', '/nu-exista']) {
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();
  }
  await page.goto('/jocuri?diag=1');                                    // opens Settings with the diagnostics panel
  await expect(page.getByTestId('diagnostics')).toBeVisible();
  await page.keyboard.press('Escape');
  // from 1100 px the language is the header's pill (D-111)
  await page.getByRole('button', { name: 'EN · English' }).click();
  await openLevel(page, 'drumul-lui-tup', 'nav-01');
  for (let i = 0; i < 2; i++) await act(page, () => page.keyboard.press('ArrowRight'));
  await success(page);
  await page.goto('/progres');
  await expect(page.locator('h1').first()).toBeVisible();

  const storage = await page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage), cookie: document.cookie }));
  expect(storage.local.filter((k) => !ALLOWED.has(k))).toEqual([]);
  expect(storage.local).toEqual(expect.arrayContaining(['poiana.settings.v1', 'poiana.progress.v1']));
  expect(storage.session).toEqual([]);
  expect(storage.cookie).toBe('');
  expect(await context.cookies()).toEqual([]);
  expect(foreign).toEqual([]);
});
