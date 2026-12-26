import { expect, test } from '@playwright/test';

/** Signs that stand side by side have one weight: measured on the drawings themselves, whose boxes are cut to their ink. */
test('the four signs of the tab bar are of one size, on one line', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one screen size is enough');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/jocuri/');
  const signs = page.locator('[data-slot="tab-bar"] a svg');
  await expect(signs).toHaveCount(4);
  // (the page's own sign settles in with a small bounce)
  await expect(async () => {
    const boxes = await signs.evaluateAll((all) => all.map((el) => { const r = el.getBoundingClientRect(); return { side: Math.max(r.width, r.height), body: Math.sqrt(r.width * r.height), middle: r.top + r.height / 2 }; }));
    for (const of of ['side', 'body'] as const) {
      const sizes = boxes.map((b) => b[of]);
      expect(Math.max(...sizes) / Math.min(...sizes), `${of}: ${sizes.map(Math.round).join(', ')}`).toBeLessThan(1.15);
    }
    expect(Math.max(...boxes.map((b) => b.middle)) - Math.min(...boxes.map((b) => b.middle))).toBeLessThanOrEqual(1);
  }).toPass({ timeout: 5000 });
});

/**
 * All that a level's start card says, on a small phone, without a scroll: the three games that say the most (D-269).
 * (Once the question about the sound is answered: a new device asks it on the card, over START. Under a finger: with a mouse the
 * card draws the keyboard's keys, which no phone shows.)
 */
test.describe('on a small phone', () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const game of ['turnirul', 'eroii', 'istetii']) {
    test(`${game}: the start card of a level fits a small phone whole`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'one screen size is enough');
      await page.setViewportSize({ width: 360, height: 640 });
      await page.goto(`/joaca/${game}/nivel/u1-3?open=1`);
      await page.getByRole('button', { name: 'Nu acum' }).click();
      await page.reload();
      await page.getByRole('button', { name: 'Cum se joacă' }).click();
      const parts = page.locator('[data-rest="start"] .overflow-y-auto .overflow-y-auto');
      await expect(parts).toBeVisible();
      await expect(async () => {
        expect(await parts.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
      }).toPass({ timeout: 5000 });
    });
  }
});
