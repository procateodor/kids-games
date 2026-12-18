import { test, expect, type Page } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { act, clickPress, idle, level, openLevel, success, touchPress, type Press } from './support/play';
import { LEVELS } from './support/catalog';

/**
 * „Mărgelele lui Martinel” (bead-pattern, games plan §2.C and §3 „Tests each game needs”): level 1 by real touch
 * taps, dragging, a failed „Leagă!” that keeps every bead and is then solved, the wrong bead, keyboard only, reduced
 * motion, classroom mode on the board, axe in all three themes, and the 15 verified solutions replayed through the
 * interface on the tablet.
 */
const G = 'margelele-lui-martinel';
const tile = (page: Page, i: number) => page.getByTestId(`item-t${i}`);
const slot = (page: Page, i: number) => page.getByTestId(`slot-${i}`);
const seed = (page: Page, state: Record<string, unknown>) => page.addInitScript((s) => {
  if (sessionStorage.getItem('seeded')) return;
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, ...s }, version: 1 }));
  sessionStorage.setItem('seeded', '1');
}, state);
const project = () => test.info().project.name;

test.describe('playing', () => {
  test.skip(() => project() === 'whiteboard', 'the board runs the classroom test below');

  test('mod-01 by real touch: the white bead flies to the empty place and the cord is tied', async ({ browser }) => {
    const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 1280, height: 800 }, locale: 'ro-RO' });
    const page = await ctx.newPage();
    await openLevel(page, G, 'mod-01');
    await idle(page);
    await expect(slot(page, 5)).toHaveAttribute('data-active', 'true');
    const b = (await tile(page, 0).boundingBox())!;
    await act(page, () => page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2));
    await success(page);
    await expect(slot(page, 5)).toHaveAttribute('data-state', 'filled');
    await expect(slot(page, 5).locator('[data-token]')).toHaveAttribute('data-token', 'circle-white');
    await ctx.close();
  });

  test('mod-02: a wrong bead floats back to the tray (no „greșit”), then the right one wins', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true }, version: 1 })));
    await openLevel(page, G, 'mod-02');
    await act(page, () => tile(page, 1).click());                       // a red circle where a triangle goes
    await expect(slot(page, 5)).toHaveAttribute('data-state', 'empty');
    await expect(tile(page, 1)).toBeVisible();
    await expect(page.getByTestId('live-region')).toContainText('loc gol');
    await act(page, () => tile(page, 0).click());
    await success(page);
  });

  test('mod-04 by dragging two beads onto their places', async ({ page }) => {
    await openLevel(page, G, 'mod-04');
    for (const [t, s] of [[0, 6], [1, 7]] as const) {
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

  test('mod-08: a failed „Leagă!” keeps every bead, marks the first wrong place, then a fixed cord wins', async ({ page }) => {
    await openLevel(page, G, 'mod-08');
    const press: Press = project() === 'desktop' ? clickPress : touchPress;
    // the blue star where a blue circle goes, the yellow star, a blue circle
    for (const t of [3, 1, 0]) await act(page, () => press(tile(page, t)));
    // the nudge lasts about a second: look for it while the feedback plays, not after the queue has emptied
    await idle(page);
    await press(page.getByTestId('tie-button'));
    await expect(page.getByTestId('retry-nudge')).toBeVisible();
    await idle(page);
    await expect(page.getByTestId('host-state')).toHaveAttribute('data-phase', 'playing');
    await expect(slot(page, 4)).toHaveAttribute('data-mark', 'wrong');
    await expect(page.getByTestId('mark')).toBeVisible();
    await expect(page.getByTestId('unit')).toHaveAttribute('data-shown', 'true');
    for (const s of [4, 6, 8]) await expect(slot(page, s)).toHaveAttribute('data-state', 'filled');
    await act(page, () => press(slot(page, 4)));                        // the blue star goes back
    await expect(slot(page, 4)).not.toHaveAttribute('data-mark', 'wrong');
    await act(page, () => press(tile(page, 2)));
    await act(page, () => press(page.getByTestId('tie-button')));
    await success(page);
  });

  test('mod-10: the wrong bead falls off when tapped and the right one takes its place', async ({ page }) => {
    await openLevel(page, G, 'mod-10');
    await act(page, () => slot(page, 0).click());                       // a right bead stays
    await expect(slot(page, 0)).toHaveAttribute('data-state', 'filled');
    await act(page, () => slot(page, 5).click());
    await expect(slot(page, 5)).toHaveAttribute('data-state', 'empty');
    await act(page, () => tile(page, 0).click());
    await act(page, () => page.getByTestId('tie-button').click());
    await success(page);
  });

  test('mod-09 by keyboard only: Enter places, → moves the place, Enter on a full place empties it, Enter on „Leagă!”', async ({ page }) => {
    test.skip(project() !== 'desktop', 'keyboard runs on the desktop project');
    await openLevel(page, G, 'mod-09');
    await idle(page);
    await tile(page, 1).focus();
    await page.keyboard.press('ArrowRight');                            // the active place moves from 8 to 9
    await expect(slot(page, 8)).toHaveAttribute('data-active', 'true');
    await act(page, () => page.keyboard.press('Enter'));                // yellow circle → place 9
    await tile(page, 2).focus();
    await act(page, () => page.keyboard.press('Enter'));                // white circle → place 8 (wrong)
    await page.getByTestId('tie-button').focus();
    await act(page, () => page.keyboard.press('Enter'));
    await expect(slot(page, 7)).toHaveAttribute('data-mark', 'wrong');
    await idle(page);
    await slot(page, 7).focus();
    await act(page, () => page.keyboard.press('Enter'));
    await tile(page, 0).focus();
    await act(page, () => page.keyboard.press('Enter'));
    await page.getByTestId('tie-button').focus();
    await act(page, () => page.keyboard.press('Enter'));
    await success(page);
  });

  test('reduced motion: beads fade instead of flying, the slot ring stops pulsing, the level still plays', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openLevel(page, G, 'mod-03');
    await expect(page.locator('html')).toHaveAttribute('data-reduced-motion', 'true');
    await idle(page);
    expect(await slot(page, 3).evaluate((e) => getComputedStyle(e).animationIterationCount)).toBe('1');
    await act(page, () => tile(page, 1).click());
    await act(page, () => tile(page, 0).click());
    await success(page);
  });

  for (const theme of ['light', 'dark', 'contrast'] as const) {
    test(`axe: mod-15 in playing, after a failed check and in success (${theme})`, async ({ page }) => {
      test.skip(project() !== 'desktop', 'axe runs on the desktop project');
      await seed(page, { theme });
      await openLevel(page, G, 'mod-15');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await idle(page);
      expect(await axe(page)).toEqual([]);
      await act(page, () => tile(page, 0).click());
      await act(page, () => tile(page, 1).click());
      await act(page, () => page.getByTestId('tie-button').click());
      await idle(page);
      expect(await axe(page)).toEqual([]);
      await act(page, () => slot(page, 7).click());
      await act(page, () => tile(page, 2).click());
      await act(page, () => page.getByTestId('tie-button').click());
      await success(page);
      expect(await axe(page)).toEqual([]);
    });
  }
});

test('classroom mode on the board: the cord plays its rhythm, no hint comes by itself, a failed check makes Hint pulse', async ({ page }) => {
  test.skip(project() !== 'whiteboard', 'board tests run in the whiteboard project');
  test.setTimeout(60_000);
  await seed(page, { classroomMode: true });
  await openLevel(page, G, 'mod-12');
  await expect(page.locator('html')).toHaveAttribute('data-classroom', 'true');
  await expect(page.getByTestId('say')).toBeVisible({ timeout: 8000 });
  await expect(page.getByTestId('listen-button')).toHaveAttribute('aria-pressed', 'true');
  await page.waitForTimeout(16_000);                                    // past the 15 s idle hint
  await expect(page.getByTestId('hint-bubble')).toHaveCount(0);
  await act(page, () => tile(page, 1).tap());                           // stomp where a clap goes
  await act(page, () => tile(page, 0).tap());
  await act(page, () => tile(page, 3).tap());                           // mod-12 has three places (AABB); a placed bead leaves the stall
  await act(page, () => page.getByTestId('tie-button').tap());
  await expect(page.getByTestId('hud-hint')).toHaveClass(/pulsing/);
  await expect(page.getByTestId('hint-bubble')).toHaveCount(0);
});

test.describe('all levels', () => {
  test.skip(() => project() !== 'tablet', 'the replay runs on the tablet project');
  for (let n = 1; n <= LEVELS.filter((l) => l.gameId === 'margelele-lui-martinel').length; n++) {   // every level, the new ones of D-120 too
    const id = `mod-${String(n).padStart(2, '0')}`;
    test(`${id}: the verified answers, tapped`, async ({ page, hasTouch }) => {
      test.setTimeout(60_000);
      const l = level(G, id);
      const press = hasTouch ? touchPress : clickPress;
      await openLevel(page, G, id);
      for (const a of l.verified.answers as Array<{ at: number; tile: number }>) {
        if ((l.config.decoys as Array<{ at: number }>).some((d) => d.at === a.at)) await act(page, () => press(slot(page, a.at)));
        await act(page, () => press(tile(page, a.tile)));
        await expect(slot(page, a.at).locator('[data-token]')).toHaveAttribute('data-token', l.config.sequence[a.at]);
      }
      if (l.config.checking === 'on-request') await act(page, () => press(page.getByTestId('tie-button')));
      await success(page);
    });
  }
});
