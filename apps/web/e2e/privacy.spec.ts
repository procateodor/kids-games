import { test, expect } from '@playwright/test';

/**
 * doc 14 §2, „Privacy”: across every screen, no request goes to another origin, no cookie is
 * set, and storage holds only the keys of doc 11 §A.7 (games-only build: settings, progress, the offline marker and
 * at most one `.corrupt` copy of each store). sessionStorage stays empty. Desktop only.
 */
test.skip(() => test.info().project.name !== 'desktop', 'privacy runs on the desktop project');

// poiana.hub.v1: the games page's favourites, order and when each game was last seen played (D-168), on the device only
const ALLOWED = new Set(['poiana.settings.v1', 'poiana.progress.v1', 'poiana.offline.v1', 'poiana.gamification.v1', 'poiana.hub.v1', 'poiana.gamification.v1.corrupt', 'poiana.settings.v1.corrupt', 'poiana.progress.v1.corrupt', 'poiana.avatar.v1', 'poiana.avatar.v1.corrupt', 'poiana.medals.v1', 'poiana.medals.v1.corrupt']);

test('every screen: own origin only, no cookies, documented storage keys only', async ({ page, context, baseURL }) => {
  test.setTimeout(90_000);
  const origin = new URL(baseURL!).origin;
  const foreign: string[] = [];
  context.on('request', (r) => { const u = new URL(r.url()); if (['http:', 'https:'].includes(u.protocol) && u.origin !== origin) foreign.push(r.url()); });

  await page.goto('/');
  await page.getByRole('button', { name: 'Intră în poiană' }).click();
  // (who plays and the adults' corner write nothing of their own until an adult makes something there: family.spec.ts lists what then is)
  for (const path of ['/jocuri', '/cine/', '/cont/', '/nu-exista']) {
    await page.goto(path);
    await expect(page.locator('h1').first()).toBeVisible();
  }
  await page.goto('/jocuri?diag=1');                                    // opens Settings with the diagnostics panel
  await expect(page.getByTestId('diagnostics')).toBeVisible();
  await page.keyboard.press('Escape');
  // the bar's RO/EN switch (D-127, D-128)
  await page.getByRole('radio', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  const storage = await page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.keys(sessionStorage), cookie: document.cookie }));
  expect(storage.local.filter((k) => !ALLOWED.has(k))).toEqual([]);
  expect(storage.local).toEqual(expect.arrayContaining(['poiana.settings.v1', 'poiana.progress.v1']));
  expect(storage.session).toEqual([]);
  expect(storage.cookie).toBe('');
  expect(await context.cookies()).toEqual([]);
  expect(foreign).toEqual([]);
});
