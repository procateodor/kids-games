import { test, expect, type Page } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { idle, level, openLevel, success } from './support/play';
import { LEVELS } from './support/catalog';

/**
 * „Grădina Ilincăi” (D-115, D-116): level 1 by one arrow key, the shield and the curl (a bump never ends the game,
 * nothing eaten is lost), the D-pad as a labelled group, the endless garden (it counts on past the sticker and ends only
 * on „Gata!”), and axe in the three themes on the desktop project; every level replayed from its `verified` route on the
 * tablet project, by real taps on the on-screen arrows.
 */
const G = 'gradina-ilincai';
type Dir = 'up' | 'down' | 'left' | 'right';
const LETTER: Record<string, Dir> = { U: 'up', D: 'down', L: 'left', R: 'right' };
const KEY: Record<Dir, string> = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };

const seed = (page: Page, state: Record<string, unknown> = {}) => page.addInitScript((s) => {
  if (sessionStorage.getItem('seeded')) return;
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, ...s }, version: 1 }));
  sessionStorage.setItem('seeded', '1');
}, state);
const head = (page: Page) => page.getByTestId('crawler-head');
const cell = (page: Page) => head(page).getAttribute('data-cell');

/**
 * Follows a level's verified route („R3 U2 L3”): the first arrow starts her (one step at once), then each turn's arrow
 * is pressed once the head has taken the steps before it, so the garden's clock carries it on its next tick.
 */
async function followRoute(page: Page, route: string, press: (d: Dir) => Promise<void>) {
  const runs = route.split(' ').map((r) => ({ dir: LETTER[r[0]!]!, n: Number(r.slice(1)) }));
  const turnsAt: Array<{ step: number; dir: Dir }> = [];
  let total = 0;
  for (const [i, r] of runs.entries()) {
    if (i > 0) turnsAt.push({ step: total, dir: r.dir });
    total += r.n;
  }
  let last = await cell(page);
  let steps = 0;
  await press(runs[0]!.dir);
  const deadline = Date.now() + 160_000;
  while (steps < total && Date.now() < deadline) {
    const now = await cell(page);
    if (now !== last) { steps++; last = now; }
    if (turnsAt[0] && steps === turnsAt[0].step) await press(turnsAt.shift()!.dir);
    if (await page.getByTestId('success-overlay').isVisible()) return;
    await page.waitForTimeout(15);
  }
}

test.describe('desktop', () => {
  test.skip(() => test.info().project.name !== 'desktop', 'interaction tests run on the desktop project');
  test.beforeEach(({ page }) => seed(page));

  test('grd-01 by the keyboard: one arrow, and Ilinca eats 1, 2, 3 on her own', async ({ page }) => {
    await openLevel(page, G, 'grd-01');
    await expect(cell(page)).resolves.toBe('1,2');
    await page.keyboard.press('ArrowRight');
    await success(page);
    await expect(page.getByTestId('leaf-2')).toHaveAttribute('data-eaten', 'true');
  });

  test('a heart only stops her; without one she curls back to the start and keeps every leaf she ate', async ({ page }) => {
    // grd-09: one heart; leaves 10 and 20 lie straight ahead on her row, then the fence. Nothing here depends on timing:
    // she eats both on her own, the fence stops her (the heart is used), and the same arrow again has no heart to spend.
    await openLevel(page, G, 'grd-09');
    await expect(page.getByRole('img', { name: /: 1$/ })).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('img', { name: /: 0$/ })).toBeVisible({ timeout: 10_000 });
    await expect(cell(page)).resolves.toBe('9,1');                        // stopped at the fence, where she was
    await expect(page.getByTestId('leaf-1')).toHaveAttribute('data-eaten', 'true');
    await idle(page);
    await page.keyboard.press('ArrowRight');                             // into the fence again, no heart left
    await expect.poll(() => cell(page)).toBe('2,1');                     // curled back to the start…
    await expect(page.getByTestId('leaf-0')).toHaveAttribute('data-eaten', 'true');   // …both leaves stay eaten
    await expect(page.getByTestId('leaf-1')).toHaveAttribute('data-eaten', 'true');
    await expect(page.getByTestId('success-overlay')).toBeHidden();
  });

  test('the on-screen arrows are a labelled group of four named buttons, and they steer too', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, speed: 'slow' }, version: 1 })));
    await openLevel(page, G, 'grd-02');
    const pad = page.getByRole('group', { name: /Ilinca/ });
    await expect(pad.getByRole('button')).toHaveCount(4);
    await followRoute(page, level(G, 'grd-02').verified.route, (d) => page.getByTestId(`crawl-pad-${d}`).click());
    await success(page);
  });

  test('the endless garden: one leaf at a time, counting on; „Gata!” only once the sticker is earned', async ({ page }) => {
    test.setTimeout(150_000);
    await page.addInitScript(() => localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, speed: 'slow' }, version: 1 })));
    await openLevel(page, G, 'grd-06');
    await expect(page.getByTestId('crawl-goal')).toBeVisible();
    await expect(page.getByTestId('crawl-finish')).toHaveCount(0);
    await expect(page.locator('[data-testid="leaf-0"]')).toHaveCount(1);
    await followRoute(page, level(G, 'grd-06').verified.route, (d) => page.keyboard.press(KEY[d]));
    await expect(page.getByTestId('crawl-finish')).toBeVisible();          // ten leaves: the sticker is earned…
    await expect(page.getByTestId('success-overlay')).toBeHidden();        // …and she keeps counting until the child stops
    await expect(page.locator('[data-testid="leaf-0"]')).toHaveCount(1);
    await page.getByTestId('crawl-finish').click();
    await success(page);
  });

  for (const theme of ['light', 'dark', 'contrast'] as const) {
    test(`axe (${theme}): grd-01 waiting and in success, grd-08 and the endless grd-06 waiting`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.addInitScript((t) => {
        localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, theme: t }, version: 1 }));
      }, theme);
      await openLevel(page, G, 'grd-01');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await idle(page);
      expect(await axe(page)).toEqual([]);
      await page.keyboard.press('ArrowRight');
      await success(page);
      expect(await axe(page)).toEqual([]);
      for (const id of ['grd-08', 'grd-06']) {
        await openLevel(page, G, id);
        await idle(page);
        expect(await axe(page), id).toEqual([]);
      }
    });
  }
});

test.describe('tablet', () => {
  test.skip(() => test.info().project.name !== 'tablet', 'touch and all-levels run on the tablet project');
  // „Slower animations” slows the garden's clock as well (1.6×), so a tap under a loaded machine lands before the next step.
  test.beforeEach(({ page }) => seed(page, { speed: 'slow' }));

  for (let n = 1; n <= LEVELS.filter((l) => l.gameId === 'gradina-ilincai').length; n++) {   // every level, the new ones of D-120 too
    const id = `grd-${String(n).padStart(2, '0')}`;
    test(`${id}: the verified route, tapped on the arrows`, async ({ page }) => {
      test.setTimeout(180_000);
      await openLevel(page, G, id);
      const l = level(G, id);
      await followRoute(page, l.verified.route, (d) => page.getByTestId(`crawl-pad-${d}`).tap());
      if (l.config.endless) await page.getByTestId('crawl-finish').tap();   // the endless garden ends when the child says so
      await success(page);
    });
  }
});

