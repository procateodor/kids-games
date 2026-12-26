import { test, expect, type Page } from '@playwright/test';
import { returningVisit } from './support/visit';

/*
 * „Profilul meu” (`/jocuri/profil/`): the child's own character. What only a real browser shows: the way there from the
 * tabs, choices that outlive a reload and a lost network, a piece bought with real taps, and the stage in view at every size.
 */

const start = (page: Page, gems = 0) => page.addInitScript((g) => {
  if (localStorage.getItem('poiana.gamification.v1')) return;
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { muted: true, locale: 'ro', reducedMotion: 'on' }, version: 1 }));
  localStorage.setItem('poiana.gamification.v1', JSON.stringify({ state: { data: { gems: g, stats: { runs: 1 } } }, version: 2 }));
}, gems);
const stage = (page: Page) => page.locator('[data-stage]');
const sign = (page: Page, id: string) => page.locator(`[data-sign="${id}"]`).click();

test.beforeEach(async ({ page }) => { await returningVisit(page); });

test('the fourth tab leads to it, and what is chosen there is the tab’s and the league’s face after a reload', async ({ page }) => {
  await start(page);
  await page.goto('/jocuri/');
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Eu', exact: true }).click();
  await expect(page).toHaveURL(/\/jocuri\/profil\/?$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Vulpița Veselă$/);
  await sign(page, 'hat');
  await page.locator('[data-key="hat/cap"]').click();
  await expect(stage(page).locator('[data-piece="hat"]')).not.toHaveCount(0);
  await page.reload();
  await expect(stage(page).locator('[data-piece="hat"]')).not.toHaveCount(0);
  await page.goto('/jocuri/clasament/');
  await page.locator('[data-slot="league-table"]').getByRole('link', { name: /Vulpița Veselă/ }).click();
  await expect(page).toHaveURL(/\/jocuri\/profil\/?$/);
});

test('a piece for gems is tried on, bought by two taps, paid once and kept', async ({ page }) => {
  await start(page, 130);
  await page.goto('/jocuri/profil/');
  await sign(page, 'hat');
  await page.locator('[data-gems="mushroom"]').click();
  const buy = page.locator('[data-buy]');
  await expect(buy).toBeInViewport();
  await buy.dblclick();
  await expect(buy).toBeVisible();
  await page.waitForTimeout(600);
  await buy.click();
  await expect(buy).toHaveCount(0);
  await page.reload();
  await sign(page, 'hat');
  await expect(page.locator('[data-key="hat/mushroom"]')).toHaveAttribute('aria-checked', 'true');
  expect(await page.evaluate(() => (JSON.parse(localStorage.getItem('poiana.gamification.v1')!) as { state: { data: { gems: number } } }).state.data.gems)).toBe(30);
});

test('works by keyboard alone', async ({ page }) => {
  await start(page);
  await page.goto('/jocuri/profil/');
  await page.locator('[data-sign="kind"]').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-sign="hat"]')).toBeFocused();
  await page.locator('[data-key="hat/none"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-key="hat/cap"]')).toBeFocused();
  await expect(page.locator('[data-key="hat/cap"]')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Control+z');
  await expect(page.locator('[data-key="hat/none"]')).toHaveAttribute('aria-checked', 'true');
});

test('the character and a whole row of keys are on the first screen, at every size, and nothing moves as the wardrobe comes', async ({ page }) => {
  await start(page);
  for (const [w, h] of [[320, 568], [390, 844], [568, 320], [844, 390], [768, 1024], [1280, 800]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/jocuri/profil/', { waitUntil: 'commit' });
    await expect(stage(page)).toBeVisible();
    const before = await stage(page).boundingBox();
    const key = page.locator('[data-key="kind/fox"]');
    await expect(key).toBeVisible();
    expect(await stage(page).boundingBox(), `the stage at ${w}×${h}`).toEqual(before);
    const { bottom, limit } = await key.evaluate((el) => {
      const tabs = document.querySelector('[data-slot=tab-bar]')?.getBoundingClientRect();
      return { bottom: el.getBoundingClientRect().bottom, limit: tabs?.height ? tabs.top : innerHeight };
    });
    expect(bottom, `the first keys at ${w}×${h}`).toBeLessThanOrEqual(limit);
  }
});

test('nothing of the drawer is seen beside the stage or the signs as it scrolls under them', async ({ page }) => {
  await start(page);
  for (const [w, h] of [[320, 568], [402, 874], [700, 1000], [768, 1024]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/jocuri/profil/');
    await expect(page.locator('[data-key="kind/fox"]')).toBeVisible();
    const seen = await page.evaluate(() => {
      const out: string[] = [];
      const held = [document.querySelector('[data-stage]')!, document.querySelector('[role=tablist]')!];
      for (let y = 0; y <= document.documentElement.scrollHeight - innerHeight; y += 40) {
        scrollTo({ top: y, behavior: 'instant' });
        for (const box of held.map((el) => el.getBoundingClientRect())) for (let at = Math.max(0, box.top) + 2; at < box.bottom - 1; at += 8) for (const x of [1, 6, 12, innerWidth - 12, innerWidth - 6, innerWidth - 1]) {
          if (document.elementFromPoint(x, at)?.closest('#drawer')) out.push(`${x}, ${Math.round(at)}, scrolled ${y}`);
        }
      }
      return out;
    });
    expect(seen, `${w}×${h}`).toEqual([]);
  }
});

test('the sign that is open stays in sight, beside the stage too, and a scarf leaves nobody undressed', async ({ page }) => {
  await start(page);
  for (const [w, h] of [[320, 568], [568, 320], [844, 390], [768, 1024]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/jocuri/profil/');
    for (const id of ['hat', 'glasses', 'pal', 'mouth', 'name']) {
      await sign(page, id);
      await expect.poll(() => page.locator(`[data-sign="${id}"]`).evaluate((el) => {
        const row = el.closest('[role=tablist]')!.getBoundingClientRect(), key = el.getBoundingClientRect();
        return Math.min(key.left - row.left, row.right - key.right) >= 0;
      }), `${id} at ${w}×${h}`).toBe(true);
    }
  }
  await sign(page, 'kind');
  await page.locator('[data-key="kind/child"]').click();
  await sign(page, 'clothes');
  await page.locator('[data-key="clothes/scarf"]').click();
  // a sleeve on each arm, and what is worn under the scarf on the body
  await expect(stage(page).locator('[data-piece="clothes"]')).toHaveCount(3);
});
