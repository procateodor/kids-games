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
