import { test, expect, type Page } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { act, clickPress, idle, level, openLevel, success, touchPress, type Press } from './support/play';
import { solve } from '../src/engines/syllable-words/logic/solver';
import { configSchema } from '../src/engines/syllable-words/schema';
import { LEVELS } from './support/catalog';

/**
 * „Cuvintele Ilincăi” (syllable-words, games plan §2.B and §3 „Tests each game needs”): level 1 by real touch taps, a
 * wrong caterpillar that wobbles and is followed by Ilinca clapping again, dragging leaves onto her segments, a failed
 * „Citește!” that keeps every leaf and is then solved, two words from shared leaves, cutting a word by keyboard only,
 * reduced motion, classroom mode on the board, axe in all three themes, and the 15 verified solutions replayed through
 * the interface on the tablet.
 */
const G = 'cuvintele-ilincai';
const tile = (page: Page, i: number) => page.getByTestId(`item-t${i}`);
const slot = (page: Page, i: number) => page.getByTestId(`slot-${i}`);
const choice = (page: Page, i: number) => page.getByTestId(`choice-${i}`);
const gap = (page: Page, i: number) => page.getByTestId(`gap-${i}`);
const read = (page: Page) => page.getByTestId('read-button');
const seed = (page: Page, state: Record<string, unknown>) => page.addInitScript((s) => {
  if (sessionStorage.getItem('seeded')) return;
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, ...s }, version: 1 }));
  sessionStorage.setItem('seeded', '1');
}, state);
const project = () => test.info().project.name;

/** Replays the solver's script through the interface: a caterpillar or picture, a leaf (to the active segment), a cut, „Citește!”. */
async function playSolution(page: Page, id: string, press: Press) {
  const config = configSchema.parse(level(G, id).config);
  for (const a of solve(config).script) {
    if (a.type === 'choose') await act(page, () => press(choice(page, a.index)));
    else if (a.type === 'place') {
      await act(page, () => press(tile(page, a.tile)));
      // in a word chain (D-120) the leaf that finishes a word moves on to start the next one, so its slot empties again
      if (config.task.mode === 'chain') await idle(page);
      else await expect(slot(page, a.at)).toHaveAttribute('data-state', 'filled');
    } else if (a.type === 'cut') await act(page, () => press(gap(page, a.gap)));
    else if (a.type === 'read') await act(page, () => press(read(page)));
  }
}

test.describe('playing', () => {
  test.skip(() => project() === 'whiteboard', 'the board runs the classroom test below');

  test('sil-01 by real touch: the caterpillar with two segments, and Ilinca grows ME-RE', async ({ browser }) => {
    const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 800 }, locale: 'ro-RO' });
    const page = await ctx.newPage();
    await openLevel(page, G, 'sil-01');
    await idle(page);
    await expect(page.getByTestId('clap-button')).toBeVisible();
    const b = (await choice(page, 1).boundingBox())!;
    await act(page, () => page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2));
    await success(page);
    await expect(page.locator('[data-el="seg:1"]')).toContainText('RE');
    await ctx.close();
  });

  test('sil-02: a wrong caterpillar wobbles and Ilinca claps again (no „greșit”), then the right one wins', async ({ page }) => {
    await seed(page, {});
    await openLevel(page, G, 'sil-02');
    await act(page, () => choice(page, 2).click());
    await expect(page.getByTestId('host-state')).toHaveAttribute('data-phase', 'playing');
    await expect(page.getByTestId('live-region')).toContainText('omida');
    await act(page, () => choice(page, 0).click());
    await success(page);
  });

  test('sil-05: the picture that starts with ME flies to Ilinca', async ({ page }) => {
    await openLevel(page, G, 'sil-05');
    await expect(choice(page, 1)).toContainText('ME');
    await act(page, () => choice(page, 1).click());
    await success(page);
    // the chosen card keeps its index by Ilinca's mouth (D-120: the nibble finds the picture it bites)
    await expect(page.getByTestId('picture-1')).toBeVisible();
    await expect(choice(page, 1)).toHaveCount(0);
  });

  test('sil-08 by dragging two leaves onto Ilinca', async ({ page }) => {
    await openLevel(page, G, 'sil-08');
    for (const [t, s] of [[0, 0], [1, 1]] as const) {
      await idle(page);
      const a = (await tile(page, t).boundingBox())!;
      const z = (await slot(page, s).boundingBox())!;
      await act(page, async () => {
        await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
        await page.mouse.down();
        await page.mouse.move(a.x + a.width / 2 + 20, a.y + a.height / 2 - 20, { steps: 4 });
        await page.mouse.move(z.x + z.width / 2, z.y + z.height / 2, { steps: 12 });
        await page.mouse.up();
      });
    }
    await success(page);
  });

  test('sil-11: a failed „Citește!” keeps every leaf and marks the first wrong segment, then a fixed word wins', async ({ page }) => {
    await openLevel(page, G, 'sil-11');
    const press: Press = project() === 'desktop' ? clickPress : touchPress;
    for (const t of [2, 3, 1]) await act(page, () => press(tile(page, t)));      // FLU, SA, RE
    // the nudge lasts about a second: look for it while the feedback plays, not after the queue has emptied
    await idle(page);
    await press(read(page));
    await expect(page.getByTestId('retry-nudge')).toBeVisible();
    await idle(page);
    await expect(page.getByTestId('host-state')).toHaveAttribute('data-phase', 'playing');
    await expect(slot(page, 1)).toHaveAttribute('data-mark', 'wrong');
    await expect(page.getByTestId('mark')).toBeVisible();
    for (const s of [0, 1, 2]) await expect(slot(page, s)).toHaveAttribute('data-state', 'filled');
    await act(page, () => press(slot(page, 1)));                                // SA goes back to the bed
    await expect(slot(page, 1)).not.toHaveAttribute('data-mark', 'wrong');
    await act(page, () => press(tile(page, 0)));                                // TU
    await act(page, () => press(read(page)));
    await success(page);
  });

  test('sil-12 by keyboard only: Enter places a leaf, ← and Delete empty a segment, two words from shared leaves', async ({ page }) => {
    test.skip(project() !== 'desktop', 'keyboard runs on the desktop project');
    await openLevel(page, G, 'sil-12');
    await idle(page);
    await tile(page, 2).focus();
    await act(page, () => page.keyboard.press('Enter'));                       // PE → segment 1
    await tile(page, 0).focus();
    await page.keyboard.press('ArrowLeft');                                    // the active segment goes back to 1
    await expect(slot(page, 0)).toHaveAttribute('data-active', 'true');
    await act(page, () => page.keyboard.press('Delete'));                      // PE goes back
    await expect(slot(page, 0)).toHaveAttribute('data-state', 'empty');
    await act(page, () => page.keyboard.press('Enter'));                       // ME → segment 1
    await tile(page, 1).focus();
    await act(page, () => page.keyboard.press('Enter'));                       // RE → segment 2
    await read(page).focus();
    await act(page, () => page.keyboard.press('Enter'));                       // MERE is made; the leaves come back
    await expect(page.getByTestId('picture-0')).toHaveAttribute('data-found', 'true');
    await expect(slot(page, 0)).toHaveAttribute('data-state', 'empty');
    for (const t of [2, 1]) { await tile(page, t).focus(); await act(page, () => page.keyboard.press('Enter')); }
    await read(page).focus();
    await act(page, () => page.keyboard.press('Enter'));
    await success(page);
  });

  test('sil-14 by keyboard only: a wrong cut is marked, then the right cuts win', async ({ page }) => {
    test.skip(project() !== 'desktop', 'keyboard runs on the desktop project');
    await openLevel(page, G, 'sil-14');
    await idle(page);
    await gap(page, 3).focus();
    await act(page, () => page.keyboard.press('Enter'));                       // FÂNT | ÂNĂ
    await expect(gap(page, 3)).toHaveAttribute('aria-pressed', 'true');
    await read(page).focus();
    await act(page, () => page.keyboard.press('Enter'));
    await expect(gap(page, 2)).toHaveAttribute('data-mark', 'true');
    await idle(page);
    for (const g of [3, 2, 4]) { await gap(page, g).focus(); await act(page, () => page.keyboard.press('Enter')); }
    await read(page).focus();
    await act(page, () => page.keyboard.press('Enter'));
    await success(page);
  });

  test('reduced motion: leaves fade instead of flying, nothing animates for longer than 200 ms, the levels still play', async ({ page }) => {
    test.setTimeout(60_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      const w = window as unknown as { __maxAnim: { ms: number; what: string } };
      w.__maxAnim = { ms: 0, what: '' };
      setInterval(() => {
        for (const a of document.getAnimations()) {
          if (a.playState !== 'running') continue;
          const t = a.effect?.getComputedTiming();
          const ms = t?.activeDuration === Infinity ? Infinity : Number(t?.activeDuration ?? 0);
          const target = (a.effect as KeyframeEffect | null)?.target as HTMLElement | null;
          if (target?.closest?.('[data-testid="success-overlay"]')) continue;
          if (ms > w.__maxAnim.ms) w.__maxAnim = { ms, what: `${(a as CSSAnimation).animationName ?? 'waapi'} on ${target?.getAttribute?.('class') || target?.tagName}` };
        }
      }, 50);
    });
    await openLevel(page, G, 'sil-10');
    await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
    await idle(page);
    expect(await slot(page, 0).evaluate((e) => getComputedStyle(e).animationIterationCount)).toBe('1');
    await act(page, () => tile(page, 0).click());                              // COV on segment 1: floats back
    await act(page, () => tile(page, 2).click());
    await act(page, () => tile(page, 0).click());
    await success(page);
    const max = await page.evaluate(() => (window as unknown as { __maxAnim: { ms: number; what: string } }).__maxAnim);
    expect(max.ms, max.what).toBeLessThanOrEqual(200);
  });

  for (const theme of ['light', 'dark', 'contrast'] as const) {
    test(`axe: sil-13 in playing, after a failed check and in success (${theme})`, async ({ page }) => {
      test.skip(project() !== 'desktop', 'axe runs on the desktop project');
      await seed(page, { theme });
      await openLevel(page, G, 'sil-13');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await idle(page);
      expect(await axe(page)).toEqual([]);
      for (const t of [0, 1, 3]) await act(page, () => tile(page, t).click());  // BA, LAN, TA
      await act(page, () => read(page).click());
      await idle(page);
      expect(await axe(page)).toEqual([]);
      await act(page, () => slot(page, 2).click());
      await act(page, () => tile(page, 2).click());                            // ȚĂ
      await act(page, () => read(page).click());
      await success(page);
      expect(await axe(page)).toEqual([]);
    });
  }
});

test('classroom mode on the board: no hint comes by itself, a failed „Citește!” makes Hint pulse', async ({ page }) => {
  test.skip(project() !== 'whiteboard', 'board tests run in the whiteboard project');
  test.setTimeout(60_000);
  await seed(page, { classroomMode: true });
  await openLevel(page, G, 'sil-11');
  await expect(page.locator('html')).toHaveAttribute('data-classroom', 'true');
  await page.waitForTimeout(21_000);                                          // past the 20 s idle hint
  await expect(page.getByTestId('hint-bubble')).toHaveCount(0);
  for (const t of [3, 0, 1]) await act(page, () => tile(page, t).tap());       // SA, TU, RE
  await act(page, () => read(page).tap());
  await expect(page.getByTestId('hud-hint')).toHaveClass(/pulsing/);
  await expect(page.getByTestId('hint-bubble')).toHaveCount(0);
});

test.describe('all levels', () => {
  test.skip(() => project() !== 'tablet', 'the replay runs on the tablet project');
  for (let n = 1; n <= LEVELS.filter((l) => l.gameId === 'cuvintele-ilincai').length; n++) {   // every level, the new ones of D-120 too
    const id = `sil-${String(n).padStart(2, '0')}`;
    test(`${id}: the verified solution, tapped`, async ({ page, hasTouch }) => {
      test.setTimeout(60_000);
      expect(solve(configSchema.parse(level(G, id).config)).facts).toEqual(level(G, id).verified);
      await openLevel(page, G, id);
      await playSolution(page, id, hasTouch ? touchPress : clickPress);
      await success(page);
    });
  }
});
