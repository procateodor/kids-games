import { test, expect } from '@playwright/test';

test('loads both fonts from the bundle, shows Romanian letters, makes no foreign request', async ({ page, baseURL }) => {
  const foreign: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith(baseURL!) && !r.url().startsWith('data:')) foreign.push(r.url()); });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Poiana' })).toBeVisible();
  await expect(page.getByText(/ă â î ș ț/)).toBeVisible();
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
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(foreign).toEqual([]);
});
