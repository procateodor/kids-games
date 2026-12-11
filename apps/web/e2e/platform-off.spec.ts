import { test, expect } from '@playwright/test';
import { act, openLevel, success } from './support/play';

/**
 * Doc 16 §1.1, „Anonymous mode makes no /api request”: the games-only build (VITE_PLATFORM unset) goes through the
 * shell, the diagnostics panel and a played level without one request under /api, and shows no server row.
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
  await openLevel(page, 'drumul-lui-tup', 'nav-01');
  for (let i = 0; i < 2; i++) await act(page, () => page.keyboard.press('ArrowRight'));
  await success(page);
  await page.goto('/progres');
  await expect(page.locator('h1').first()).toBeVisible();

  // Doc 13 Phase 17 §13: the games-only build contains every level and no lock; a plus level plays from the bundle.
  for (const game of ['drumul-lui-tup', 'balanta-lui-martinel']) {
    await page.goto(`/jocuri/${game}`);
    const tabs = page.getByRole('tab');
    for (let i = 0; i < await tabs.count(); i++) {
      await tabs.nth(i).click();
      await expect(page.locator('#band-panel [data-testid^="level-node-"]').first()).toBeVisible();
      await expect(page.getByTestId('lock-badge')).toHaveCount(0);
    }
  }
  await openLevel(page, 'drumul-lui-tup', 'nav-13');

  expect(api).toEqual([]);
});
