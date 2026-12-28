import { expect, test } from '@playwright/test';
import { hasCharacter, playedBefore, returningVisit } from './support/visit';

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

/** Three digits of stars and a record of five: the key of some games' cards went under the tiles, alone at the left. */
test('a long-time player: every game card keeps its key beside its tiles, and a record reads the same in both places', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'sizes are set in the test');
  const ids = ['sarpele', 'autostrada', 'racheta', 'dealuri', 'bolidul', 'norisor', 'perechile', 'goana'];
  await page.addInitScript((games) => {
    const levels = Object.fromEntries(Array.from({ length: 48 }, (_, i) => [`u${Math.floor(i / 8) + 1}-${(i % 8) + 1}`, { stars: 3, completed: true, bestScore: 900, tries: 0 }]));
    localStorage.setItem('poiana.gamification.v1', JSON.stringify({ state: { data: { games: Object.fromEntries(games.map((g) => [g, { levels, endlessBest: { calm: 98_765 } }])), stats: { bestLength: 25, bestCombo: 5, foodTotal: 300, powerUpsTotal: 20, playMs: 3e7, runs: 500, wins: 300 } } }, version: 2 }));
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, locale: 'en' }, version: 1 }));
  }, ids);
  await page.goto('/jocuri/');
  const tiles = page.locator('article ul:has(li):visible').filter({ hasText: '98.8k' });
  await expect(tiles.first()).toBeAttached();
  for (const width of [640, 768, 1024, 1180, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect.poll(() => tiles.evaluateAll((all) => all.filter((ul) => ul.nextElementSibling!.getBoundingClientRect().top >= ul.getBoundingClientRect().bottom - 2).length), { message: `keys under their tiles at ${width}` }).toBe(0);
  }
  // (a record in a pill was in capitals: „98.8K” beside „98.8k”)
  await expect(page.getByText('98.8K', { exact: false }).filter({ visible: true }).first()).toBeVisible();
  const seen = await page.evaluate(() => (document.body as HTMLElement).innerText.match(/98\.8k/gi));
  expect(new Set(seen)).toEqual(new Set(['98.8k']));
});

/** With Tab alone: one key in three came to rest under a phone's tab bar, and on a laptop the four counters above the screen. */
for (const [w, h] of [[390, 844], [1280, 800]] as const) {
  test(`what Tab reaches on the games' page is seen, forward and back, at ${w}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'sizes are set in the test');
    test.setTimeout(60_000);
    await playedBefore(page);
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/jocuri/');
    await expect(page.locator('article').last()).toBeAttached();
    const hidden = async (key: string, times: number) => {
      const found: string[] = [];
      for (let i = 0; i < times; i++) {
        await page.keyboard.press(key);
        const where = () => page.evaluate(() => {
          const el = document.activeElement!;
          if (el === document.body) return '';
          const r = el.getBoundingClientRect();
          const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          const bar = top?.closest('[data-slot="tab-bar"]');
          return r.bottom <= 0 || r.top >= innerHeight || (bar && !bar.contains(el)) ? el.getAttribute('aria-label') ?? el.textContent!.slice(0, 40) : '';
        });
        if (await where()) { await page.waitForTimeout(150); const still = await where(); if (still) found.push(still); }
      }
      return found;
    };
    expect(await hidden('Tab', 85)).toEqual([]);
    expect(await hidden('Shift+Tab', 60)).toEqual([]);
  });
}

/** And whole, with Shift and Tab too: a level's key rested up to 10 px under a game's bar, a name's key 9 px under the wardrobe's signs. */
for (const [w, h, path, sign] of [[844, 390, '/jocuri/sarpele/', ''], [390, 844, '/jocuri/profil/', 'name']] as const) {
  test(`what Tab comes back to is not under what is pinned over the page: ${path}${sign} at ${w}×${h}`, async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'sizes are set in the test');
    test.setTimeout(60_000);
    await returningVisit(page);
    await playedBefore(page);
    await hasCharacter(page);
    await page.setViewportSize({ width: w, height: h });
    await page.goto(path);
    await expect(page.locator('main h1').first()).toBeVisible();
    if (sign) await page.locator(`[data-sign="${sign}"]`).click();
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => { scrollTo(0, document.documentElement.scrollHeight); [...document.querySelectorAll<HTMLElement>('main a[href], main button')].filter((el) => el.checkVisibility() && el.tabIndex >= 0).at(-1)!.focus(); });
    /** How much of the top of the key in focus lies under something pinned that does not hold it. */
    const under = () => page.evaluate(() => {
      const el = document.activeElement!, r = el.getBoundingClientRect();
      if (el === document.body || !el.closest('main')) return '';
      let px = 0;
      for (; px < r.height; px++) {
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + px + 0.5);
        let by = top;
        while (by && !['sticky', 'fixed'].includes(getComputedStyle(by).position)) by = by.parentElement;
        if (top && (!by || by.contains(el))) break;
      }
      return px > 1 ? `${(el.getAttribute('aria-label') ?? el.textContent!).slice(0, 40)}: ${px} px` : '';
    });
    const found: string[] = [];
    for (let i = 0; i < 75; i++) {
      await page.keyboard.press('Shift+Tab');
      if (!(await under())) continue;
      await page.waitForTimeout(250);
      const still = await under();
      if (still) found.push(still);
    }
    expect(found).toEqual([]);
  });
}
