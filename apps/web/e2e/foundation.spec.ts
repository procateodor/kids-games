import { test, expect } from '@playwright/test';

test('loads both fonts from the bundle with Romanian glyphs, makes no foreign request', async ({ page, baseURL }) => {
  const foreign: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith(baseURL!) && !r.url().startsWith('data:')) foreign.push(r.url()); });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Bun venit în Poiana!' })).toBeVisible();
  const fonts = await page.evaluate(async () => {
    const faces = [
      ...(await document.fonts.load('700 32px "Baloo 2 Variable"', 'aăâîșț')),
      ...(await document.fonts.load('500 20px "Nunito Variable"', 'aăâîșț')),
    ];
    return {
      loaded: faces.length,
      baloo: document.fonts.check('700 32px "Baloo 2 Variable"', 'aăâîșț'),
      nunito: document.fonts.check('500 20px "Nunito Variable"', 'aăâîșț'),
    };
  });
  expect(fonts).toEqual({ loaded: 4, baloo: true, nunito: true });
  expect(foreign).toEqual([]);
});

// Doc 14 §7: the old-browser page appears below the floor instead of a blank screen. No browser below the floor
// exists here, so the check is forced to fail: `CSS.supports` answers false before floor-check.js runs.
test('below the browser floor the old-browser message replaces the app', async ({ page }) => {
  await page.addInitScript(() => { CSS.supports = () => false; });
  await page.goto('/');
  await expect(page.getByText('Browserul acestui dispozitiv este prea vechi pentru Poiana.', { exact: false })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Bun venit în Poiana!' })).toHaveCount(0);
  expect(await page.evaluate(() => (window as { __poianaUnsupported?: boolean }).__poianaUnsupported)).toBe(true);
});
