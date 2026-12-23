import { test, expect, type Page } from '@playwright/test';
import { textOverflows } from './support/overflow';

/**
 * doc 14 §8.3: no text overflows in English or in the pseudo-locale (accented, bracketed, about 40 % longer, over
 * Romanian), at 1024 × 768 and 1920 × 1080. Desktop project only; the viewport is set per test.
 */
test.skip(() => test.info().project.name !== 'desktop', 'overflow runs on the desktop project');

const seed = (page: Page, locale: 'ro' | 'en') => page.addInitScript((l) => {
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, locale: l }, version: 1 }));
}, locale);

/**
 * What truncates by design carries `data-truncate`; the pseudo-locale's 40 % padding exceeds such limits on purpose, so
 * those places are checked in English only.
 */
const DESIGNED_TRUNCATION = ['[data-truncate]'];

const SHELL = ['/jocuri', '/jocuri/sarpele/', '/jocuri/autostrada/', '/jocuri/racheta/', '/jocuri/dealuri/', '/jocuri/bolidul/', '/jocuri/norisor/', '/jocuri/perechile/', '/jocuri/goana/', '/jocuri/peticele/', '/jocuri/cosurile/', '/jocuri/zidul/', '/jocuri/cartitele/', '/jocuri/culesul/', '/jocuri/livada/', '/jocuri/turnul/', '/jocuri/bulele/', '/jocuri/baia/', '/jocuri/camara/', '/jocuri/istetii/', '/jocuri/paznicii/', '/jocuri/turnirul/', '/jocuri/stropii/', '/jocuri/eroii/', '/jocuri/catesunt/', '/jocuri/bucatele/', '/jocuri/clasament/', '/jocuri/misiuni/', '/nu-exista'];

for (const [label, locale, q] of [['English', 'en', ''], ['pseudo', 'ro', '?pseudo=1']] as const) {
  for (const [w, h] of [[1024, 768], [1920, 1080]] as const) {
    test.describe(`${label} at ${w}×${h}`, () => {
      test.use({ viewport: { width: w, height: h } });
      const exempt = q ? DESIGNED_TRUNCATION : [];
      for (const path of SHELL) {
        test(`shell ${path}`, async ({ page }) => {
          await seed(page, locale);
          await page.goto(path + q);
          await expect(page.locator('main h1').first()).toBeVisible();
          await page.waitForTimeout(400);
          expect(await textOverflows(page, exempt)).toEqual([]);
        });
      }
      test('settings sheet', async ({ page }) => {
        await seed(page, locale);
        await page.goto('/jocuri' + q);
        await page.getByTestId('header-settings').click();
        await expect(page.getByRole('dialog', { name: /Setări|Settings|\[/ })).toBeVisible();
        await page.waitForTimeout(600);
        expect(await textOverflows(page, exempt)).toEqual([]);
      });
    });
  }
}

/**
 * doc 11 §C.9 „at 200 % zoom in the shell”: a 1920 × 1080 screen at 200 % is a 960 × 540 CSS viewport. The
 * Romanian shell and the Settings sheet must not overflow at that size.
 */
test.describe('Romanian at 200 % zoom (960×540)', () => {
  test.use({ viewport: { width: 960, height: 540 } });
  for (const path of SHELL) {
    test(`shell ${path}`, async ({ page }) => {
      await seed(page, 'ro');
      await page.goto(path);
      await expect(page.locator('main h1').first()).toBeVisible();
      await page.waitForTimeout(400);
      expect(await textOverflows(page)).toEqual([]);
    });
  }
  test('settings sheet', async ({ page }) => {
    await seed(page, 'ro');
    await page.goto('/jocuri');
    await page.getByTestId('header-settings').click();
    await expect(page.getByRole('dialog', { name: /Setări|Settings|\[/ })).toBeVisible();
    await page.waitForTimeout(600);
    expect(await textOverflows(page)).toEqual([]);
  });
});
