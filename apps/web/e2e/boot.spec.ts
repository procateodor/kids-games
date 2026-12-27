import { expect, test } from '@playwright/test';

/** While the app's files are on their way there is a picture on the page, drawn from the page alone: never a blank sheet. */
test.use({ serviceWorkers: 'block' });
for (const colorScheme of ['light', 'dark'] as const) {
  test(`the leaf in its ring stands on the page before the stylesheet and the script are there (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    let letGo = (): void => {};
    const held = new Promise<void>((resolve) => { letGo = resolve; });
    await page.route(/\/assets\/.*\.(css|js)$/, async (route) => { await held; await route.continue(); });
    await page.goto('/jocuri/', { waitUntil: 'commit' });
    // painted, not only styled: the middle of the screen is not the bare ground its corner is
    const patch = (x: number, y: number) => page.screenshot({ clip: { x, y, width: 48, height: 48 } });
    const { width, height } = page.viewportSize()!;
    // (asked again, for as long as any other wait: a browser that has drawn no frame yet refuses to be photographed)
    await expect(async () => { expect((await patch(width / 2 - 24, height / 2 - 24)).equals(await patch(0, 0))).toBe(false); }).toPass({ timeout: 5000 });
    const box = await page.evaluate(() => ['::before', '::after'].map((p) => { const s = getComputedStyle(document.getElementById('root')!, p); return [s.content, s.position, s.width]; }));
    expect(box).toEqual([['""', 'fixed', '48px'], ['""', 'fixed', '96px']]);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toBe(colorScheme === 'dark' ? 'rgb(19, 31, 36)' : 'rgb(255, 255, 255)');
    letGo();
    await expect(page.locator('main h1').first()).toBeVisible();
    await expect(page.locator('.boot')).toHaveCount(0);
  });
}
