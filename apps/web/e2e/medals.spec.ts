import { test, expect, type Page } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { textOverflows } from './support/overflow';
import { hasCharacter, returningVisit } from './support/visit';

/*
 * The medals (D-271): what only a real browser shows. The moment of winning gives the page back as soon as its medal
 * flies, the shelf and the big view work by keyboard, and hold on the smallest phone with the largest text.
 */

const start = (page: Page, { locale = 'ro', theme = 'light', still = true, told = {} }: { locale?: 'ro' | 'en'; theme?: string; still?: boolean; told?: Record<string, number> } = {}) => page.addInitScript((o) => {
  if (localStorage.getItem('poiana.gamification.v1')) return;
  const levels = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`u${Math.floor(i / 8) + 1}-${(i % 8) + 1}`, { stars: 2, bestScore: 100, completed: true, plays: 1 }]));
  const best = { calm: 0, classic: 0, turbo: 0 };
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { muted: true, locale: o.locale, theme: o.theme, reducedMotion: o.still ? 'on' : 'off' }, version: 1 }));
  localStorage.setItem('poiana.gamification.v1', JSON.stringify({ state: { data: {
    xp: { total: 260, byDay: {} }, stats: { runs: 12, wins: 9 }, achievements: { levels: 2 }, games: { sarpele: { levels: levels(16), endlessBest: best }, paznicii: { levels: levels(3), endlessBest: best } },
  } }, version: 2 }));
  localStorage.setItem('poiana.medals.v1', JSON.stringify({ state: { met: true, days: {}, told: { sarpele: 3, paznicii: 1, levels: 5, perfect: 5, games: 5, ...o.told }, worn: [], floor: {}, before: false }, version: 1 }));
}, { locale, theme, still, told });

test.beforeEach(async ({ page }) => { await returningVisit(page); });

test('a medal just won is told once, in three seconds, and the page takes presses again as it flies', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page, { still: false, told: { sarpele: 2 } });
  await page.goto('/jocuri/');
  const moment = page.locator('[data-moment="sarpele"]');
  await expect(moment).toBeVisible();
  const from = Date.now();
  await expect(moment).toHaveCSS('pointer-events', 'none', { timeout: 4000 });
  const play = page.locator('[data-today] [data-pad-start]');
  // (where the key is and what a finger would meet there, read in one step: the page may still settle)
  expect(await play.evaluate((key) => {
    const r = key.getBoundingClientRect();
    const met = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return key.contains(met) ? 'the key' : `${Math.round(r.top)}: ${met?.outerHTML.slice(0, 200)}`;
  })).toBe('the key');
  await expect(moment).toHaveCount(0);
  // (3 and what a busy machine takes)
  expect(Date.now() - from).toBeLessThan(4500);
  await page.reload();
  await expect(play).toBeVisible();
  await page.waitForTimeout(1200);
  await expect(page.locator('[data-moment]')).toHaveCount(0);
});

test('the shelf and the big view by keyboard: opened, worn, closed, and back on the same place', async ({ page }) => {
  await start(page);
  await page.goto('/jocuri/profil/');
  const place = page.getByRole('button', { name: 'Șarpele, medalie de argint' });
  await place.focus();
  await page.keyboard.press('Enter');
  const big = page.getByRole('dialog', { name: 'Șarpele' });
  await expect(big).toBeVisible();
  await big.getByRole('button', { name: 'Poartă medalia' }).focus();
  await page.keyboard.press('Enter');
  await expect(big.getByRole('status')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(big).toBeHidden();
  await expect(place).toBeFocused();
  await page.goto('/jocuri/clasament/');
  await expect(page.locator('[data-slot="league-table"] [data-medal="sarpele"]')).toBeVisible();
});

for (const theme of ['light', 'dark', 'contrast']) {
  test(`axe: a medal large (${theme})`, async ({ page }) => {
    await start(page, { theme });
    await page.goto('/jocuri/profil/');
    await page.locator('[data-medal-place="sarpele"]').click();
    await expect(page.locator('[data-big-medal] [data-medal="sarpele"]').first()).toBeVisible();
    await page.waitForTimeout(400);
    expect(await axe(page)).toEqual([]);
  });
}

for (const locale of ['ro', 'en'] as const) {
  test(`the shelf and the big view on phones with text twice as large, ${locale}`, async ({ page }) => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Page.setFontSizes', { fontSizes: { standard: 32, fixed: 26 } });
    await start(page, { locale });
    await hasCharacter(page);
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto('/jocuri/profil/');
      await expect(page.locator('[data-shelf] [data-medal="sarpele"]').first()).toBeVisible();
      await page.waitForTimeout(400);
      const past = (scope: string) => page.evaluate((q) => [...document.querySelectorAll(`${q} :is(button, a, p, h2, b, li)`)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && (r.left < -1 || r.right > innerWidth + 1); }).map((e) => e.textContent), scope);
      expect(await past('[data-shelf]'), `${width}`).toEqual([]);
      // (the count on a sign of the wardrobe stands over its corner on purpose)
      expect(await textOverflows(page, ['[data-sign]'])).toEqual([]);
      await page.locator('[data-medal-place="paznicii"]').click();
      await expect(page.locator('[data-big-medal]')).toBeVisible();
      await page.waitForTimeout(400);
      expect(await past('[data-big-medal]'), `${width}`).toEqual([]);
      // (the middle scrolls: its last line can be reached)
      const last = page.locator('[data-big-medal] [data-slot="goal-bar"]');
      await last.scrollIntoViewIfNeeded();
      await expect(last).toBeInViewport({ ratio: 0.8 });
    }
  });
}
