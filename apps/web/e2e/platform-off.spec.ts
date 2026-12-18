import { test, expect } from '@playwright/test';

/**
 * Doc 16 §1.1, „Anonymous mode makes no /api request”: the games-only build (VITE_PLATFORM unset) goes through the
 * landing, the shell and the diagnostics panel without one request under /api, and shows no server row.
 * The build check in scripts/check-bundle-size.ts proves the same from the other side: no API code in dist.
 */
test.skip(() => test.info().project.name !== 'desktop', 'runs on the desktop project');

test('the off build makes no /api request and has no server row', async ({ page, context }) => {
  test.setTimeout(90_000);
  const api: string[] = [];
  context.on('request', (r) => { if (new URL(r.url()).pathname.startsWith('/api')) api.push(r.url()); });

  await page.goto('/');
  await page.getByRole('button', { name: 'Intră în poiană' }).click();
  await page.goto('/jocuri?diag=1');
  await expect(page.getByTestId('diagnostics')).toBeVisible();
  await expect(page.getByTestId('diag-api')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.goto('/nu-exista');
  await expect(page.getByText('Pagina aceasta nu există.')).toBeVisible();

  expect(api).toEqual([]);
});
