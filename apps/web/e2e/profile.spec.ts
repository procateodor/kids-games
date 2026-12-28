import { test, expect, type Page } from '@playwright/test';
import { hasCharacter, returningVisit } from './support/visit';

/*
 * „Profilul meu” (`/jocuri/profil/`): the child's own character. What only a real browser shows: the way there from the
 * tabs, choices that outlive a reload and a lost network, a piece bought with real taps, and the stage in view at every size.
 */

const start = async (page: Page, gems = 0, made = true) => {
  if (made) await hasCharacter(page);
  await page.addInitScript((g) => {
    if (localStorage.getItem('poiana.gamification.v1')) return;
    localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { muted: true, locale: 'ro', reducedMotion: 'on' }, version: 1 }));
    localStorage.setItem('poiana.gamification.v1', JSON.stringify({ state: { data: { gems: g, stats: { runs: 1 } } }, version: 2 }));
  }, gems);
};
const stage = (page: Page) => page.locator('[data-stage]');
const sign = (page: Page, id: string) => page.locator(`[data-sign="${id}"]`).click();

test.beforeEach(async ({ page }) => { await returningVisit(page); });

test('the fourth tab leads to it, and what is chosen there is the tab’s and the league’s face after a reload', async ({ page }) => {
  await start(page, 0, false);
  await page.goto('/jocuri/');
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Eu', exact: true }).click();
  await expect(page).toHaveURL(/\/jocuri\/profil\/?$/);
  // (until then the friend who stands in for them, the same as on „Cine se joacă?”)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Țup$/);
  await page.getByRole('button', { name: 'Fă-ți personajul' }).click();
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

test('a long wish is saved for, seen on the page after a reload, and comes true once there are gems enough', async ({ page }) => {
  await start(page, 340);
  await page.goto('/jocuri/profil/');
  await sign(page, 'pal');
  await page.locator('[data-gems="balaur"]').click();
  await expect(page.locator('[data-buy]')).toHaveCount(0);
  await page.locator('[data-save]').click();
  await page.reload();
  const card = page.locator('[data-wish="balaur"]');
  await expect(card).toContainText('Ai 340 din 1.350');
  await page.evaluate(() => {
    const kept = JSON.parse(localStorage.getItem('poiana.gamification.v1')!) as { state: { data: { gems: number } } };
    kept.state.data.gems = 1400;
    localStorage.setItem('poiana.gamification.v1', JSON.stringify(kept));
  });
  await page.reload();
  await card.getByRole('button').first().click();
  const buy = page.locator('[data-buy]');
  await expect(buy).toBeInViewport();
  await buy.click();
  await page.waitForTimeout(600);
  await buy.click();
  await expect(page.locator('[data-come]')).toBeInViewport();
  await expect(card).toHaveCount(0);
  await page.reload();
  await sign(page, 'pal');
  await expect(page.locator('[data-key="pal/balaur"]')).toHaveAttribute('aria-checked', 'true');
  expect(await page.evaluate(() => (JSON.parse(localStorage.getItem('poiana.gamification.v1')!) as { state: { data: { gems: number } } }).state.data.gems)).toBe(50);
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

test('on a phone the stage and the row of signs leave the screen together at the drawer’s end', async ({ page }) => {
  await start(page);
  for (const [w, h] of [[320, 568], [390, 844]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto('/jocuri/profil/');
    await expect(page.locator('[data-key="kind/fox"]')).toBeVisible();
    await page.waitForLoadState('networkidle');
    // (on a tall phone the stage takes its small size on the way down)
    await page.evaluate(() => scrollTo({ top: 400, behavior: 'instant' }));
    await page.waitForTimeout(300);
    const apart = await page.evaluate(() => {
      const out: string[] = [];
      for (let y = 400; y <= document.documentElement.scrollHeight - innerHeight; y += 20) {
        scrollTo({ top: y, behavior: 'instant' });
        const gap = document.querySelector('[role=tablist]')!.getBoundingClientRect().top - document.querySelector('[data-stage]')!.getBoundingClientRect().bottom;
        if (Math.abs(gap) > 1) out.push(`${Math.round(gap)} px apart, scrolled ${y}`);
        // once they let go, only the last row of keys is still under them: no feet of the row before, like loose lines
        if (document.querySelector('[data-stage]')!.getBoundingClientRect().top >= -1) continue;
        const [foot, keys] = [document.querySelector('[role=tablist]')!.getBoundingClientRect().bottom - 12, [...document.querySelectorAll('#drawer button')].map((el) => el.getBoundingClientRect())];
        const last = keys.at(-1)!.top;
        for (const key of keys) if (key.top < last - 1 && key.bottom > foot) out.push(`a row at ${Math.round(key.bottom - foot)} px, scrolled ${y}`);
      }
      return out;
    });
    expect(apart, `${w}×${h}`).toEqual([]);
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

test('a prize, and the next medal, stand against the end of their bars; the sums are told once, on the card', async ({ page }) => {
  await start(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/jocuri/');
  await page.evaluate(() => {
    const kept = JSON.parse(localStorage.getItem('poiana.gamification.v1') ?? '{"state":{"data":{}},"version":2}');
    const levels = Object.fromEntries([1, 2, 3].map((n) => [`u1-${n}`, { stars: 3, bestScore: 100, completed: true, plays: 1 }]));
    kept.state.data = { ...kept.state.data, games: { turnirul: { levels, endlessBest: { calm: 0, classic: 0, turbo: 0 } } }, xp: { total: 260, byDay: {} }, stats: { ...kept.state.data.stats, runs: 12, wins: 9 } };
    localStorage.setItem('poiana.gamification.v1', JSON.stringify(kept));
  });
  await page.goto('/jocuri/profil/');
  await expect(page.locator('[data-next-piece]')).toBeVisible();
  await expect(page.locator('[data-shelf] [data-next-medal] [data-slot="medal"]').first()).toBeVisible();
  await expect(page.locator('[data-collection] dl')).toHaveCount(0);
  const apart = await page.locator('[data-next-piece] [data-slot="goal-bar"], [data-next-medal] [data-slot="goal-bar"]')
    .evaluateAll((all) => all.map((el) => el.lastElementChild!.firstElementChild!.getBoundingClientRect().left - el.firstElementChild!.getBoundingClientRect().right));
  expect(apart).toHaveLength(2);
  for (const gap of apart) expect(gap).toBeLessThanOrEqual(0);
});

test('on a phone the stage grows small as the drawer is looked through, and nothing on the page moves for it', async ({ page }) => {
  await start(page);
  await page.setViewportSize({ width: 402, height: 874 });
  await page.goto('/jocuri/profil/');
  const key = page.locator('[data-key="kind/fox"]');
  await expect(key).toBeVisible();
  // (the prizes of the collection further down come after the page: they are what makes it longer)
  await page.waitForLoadState('networkidle');
  const at = () => page.evaluate(() => {
    const box = (q: string) => document.querySelector(q)!.getBoundingClientRect();
    return { stage: Math.round(box('[data-stage]').height), signs: Math.round(box('[role=tablist]').bottom), key: Math.round(box('[data-key="kind/fox"]').top + scrollY), page: document.documentElement.scrollHeight };
  });
  // (and on a busy machine a moment after the network is quiet: the page is measured once it no longer grows)
  await expect.poll(async () => { const was = (await at()).page; await page.waitForTimeout(400); return (await at()).page - was; }).toBe(0);
  const whole = await at();
  await page.evaluate(() => scrollTo({ top: 100, behavior: 'instant' }));
  await page.waitForTimeout(300);
  expect((await at()).stage).toBe(whole.stage);
  await page.evaluate(() => scrollTo({ top: 400, behavior: 'instant' }));
  await expect.poll(async () => (await at()).signs).toBeLessThan(874 * 0.32);
  // the name and the keys on the stage are still whole, and the page is as long as it was
  expect(await at()).toMatchObject({ key: whole.key, page: whole.page });
  for (const q of ['[data-back]', '[data-poke]']) expect(await page.locator(q).evaluate((el) => { const [k, s] = [el.getBoundingClientRect(), el.closest('[data-stage]')!.getBoundingClientRect()]; return k.top >= s.top && k.bottom <= s.bottom; }), q).toBe(true);
  // another sign opens its drawer from the top, with the whole stage
  await sign(page, 'hat');
  await expect.poll(() => page.locator('[data-stage]').evaluate((el) => Math.round(el.getBoundingClientRect().height))).toBe(whole.stage);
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
