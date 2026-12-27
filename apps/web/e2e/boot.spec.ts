import { expect, test, type Page } from '@playwright/test';
import { returningVisit } from './support/visit';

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

/** After a new release the old files are gone from the host. The games ask for some of theirs quietly, in the middle of a run. */
test.describe('a file that does not come', () => {
  test.use({ serviceWorkers: 'block' });
  const mark = (page: Page) => page.evaluate(() => { document.documentElement.dataset.same = ''; });
  const same = (page: Page) => page.evaluate(() => 'same' in document.documentElement.dataset);
  /** Snake, begun and paused, with the part a gamepad needs asked for in vain while the snake was on its way. */
  async function pausedRun(page: Page): Promise<void> {
    await returningVisit(page);
    let asked = 0;
    await page.route(/\/assets\/padPanel-/, (route) => { asked++; return route.fulfill({ status: 404, body: '' }); });
    await page.goto('/joaca/sarpele/nivel/u1-1');
    await page.getByRole('button', { name: 'Start' }).click();
    await expect(page.locator('[data-rest]')).toHaveCount(0);
    await mark(page);
    await page.evaluate(() => { window.dispatchEvent(new Event('gamepadconnected')); });
    await expect.poll(() => asked).toBeGreaterThan(0);
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Pauză' })).toBeVisible();
  }

  test('leaves a run as it is when it was asked for quietly', async ({ page }) => {
    await pausedRun(page);
    expect(await same(page)).toBe(true);
    await page.getByRole('button', { name: 'Continuă' }).click();
    await expect(page.getByRole('dialog', { name: 'Pauză' })).toBeHidden();
    expect(await same(page)).toBe(true);
  });

  for (const comes of [true, false]) {
    test(`is asked for again once when the next page needs it${comes ? '' : ', and then the page says so'}`, async ({ page }) => {
      await pausedRun(page);
      let asked = 0;
      await page.route(/\/assets\/GamePage-/, (route) => (++asked > 1 && comes ? route.fallback() : route.fulfill({ status: 404, body: '' })));
      await page.getByRole('button', { name: 'Ieși', exact: true }).click();
      await expect(page.getByRole('heading', { level: 1, name: comes ? 'Șarpele' : 'Hopa, ceva n-a mers.' })).toBeVisible();
      await expect(page).toHaveURL(/\/jocuri\/sarpele\/?$/);
      expect(await same(page)).toBe(false);
      await page.waitForTimeout(1000);
      expect(asked).toBe(2);
    });
  }
});
