import { test, expect, type Locator, type Page } from '@playwright/test';
import { existsSync } from 'node:fs';
import { seriousViolations as axe } from './support/axe';
import { act, clickPress, idle, level, openLevel, success, touchPress, type Press } from './support/play';
import { LEVELS } from './support/catalog';

/**
 * „Pietrele lui Țup” (games plan §2.A, „Tests each game needs”): level 1 by real touch, a level by keyboard only, a
 * failed „Sari!” that keeps what was placed, a live wrong stone, the jumps (an overshoot, a repeat, two solutions), the
 * decoy, reduced motion, classroom mode and axe in the three themes on the desktop project; every level replayed from
 * its `verified` block through the interface on the tablet project (real touch taps).
 */
const G = 'pietrele-lui-tup';
const LOCAL_CHROMIUM = process.env.PW_CHROMIUM ?? '/opt/pw-browsers/chromium';
// An unlocked audio context, so that speak() starts (and logs) Țup's numbers.
test.use({ launchOptions: { ...(existsSync(LOCAL_CHROMIUM) ? { executablePath: LOCAL_CHROMIUM } : {}), args: ['--autoplay-policy=no-user-gesture-required'] } });

type Log = { __poianaAudioLog?: string[] };
const seed = (page: Page, state: Record<string, unknown> = {}) => page.addInitScript((s) => {
  if (sessionStorage.getItem('seeded')) return;
  localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, muted: false, ...s }, version: 1 }));
  sessionStorage.setItem('seeded', '1');
}, state);
const audioLog = (page: Page) => page.evaluate(() => (window as Log).__poianaAudioLog ?? []);
const clearLog = (page: Page) => page.evaluate(() => { (window as Log).__poianaAudioLog = []; });
const tile = (page: Page, i: number) => page.getByTestId(`item-T${i}`);
const stone = (page: Page, i: number) => page.getByTestId(`stone-${i}`);
/** Tapping an empty stone only chooses it (no engine action), so it is not an `act`. The active stone pulses for ever,
 *  so it is pressed without waiting for it to be still. */
const choose = async (page: Page, i: number, press: Press = clickPress) => {
  await idle(page);
  const slot = page.getByTestId(`slot-${i}`);
  await (press === touchPress ? slot.tap({ force: true }) : slot.click({ force: true }));
};
const place = (page: Page, i: number, press: Press = clickPress) => act(page, () => press(tile(page, i)));

interface FillTask { mode: 'fill'; stones: number[]; hidden: number[]; decoys: Array<{ at: number; shows: number }>; tray: number[]; checking: string }
interface JumpTask { mode: 'jump'; distinctSolutions: number }
/** Replays a level's `verified` block through the interface: each answer onto its stone, then „Sari!”; or the jumps. */
async function playVerified(page: Page, id: string, press: Press) {
  const l = level(G, id);
  const task = l.config.task as FillTask | JumpTask;
  if (task.mode === 'jump') {
    for (const size of (l.verified.solutions as number[]).slice(0, task.distinctSolutions)) await act(page, () => press(page.getByTestId(`jump-${size}`)));
    return;
  }
  const stones = [...new Set([...task.hidden, ...task.decoys.map((d) => d.at)])].sort((a, b) => a - b);
  const used = new Set<number>();
  (l.verified.answers as number[]).forEach((v, k) => expect(task.stones[stones[k]!]).toBe(v));
  for (const [k, value] of (l.verified.answers as number[]).entries()) {
    const at = stones[k]!;
    const t = task.tray.findIndex((x, i) => x === value && !used.has(i));
    used.add(t);
    if (task.decoys.some((d) => d.at === at)) await act(page, () => press(page.getByTestId(`slot-${at}`)));   // the decoy sinks (not active: still)
    else await choose(page, at, press);
    await place(page, t, press);
    await expect(stone(page, at)).toHaveAttribute('data-value', String(value));
  }
  if (task.checking === 'on-request') await act(page, () => press(page.getByTestId('check-button')));
}

test.describe('desktop', () => {
  test.skip(() => test.info().project.name !== 'desktop', 'interaction tests run on the desktop project');
  test.beforeEach(({ page }) => seed(page));

  test('sir-09 by keyboard only: Tab to a tile, Enter places it, ←/→ choose a stone, Delete empties it, Enter on „Sari!”', async ({ page }) => {
    await openLevel(page, G, 'sir-09');
    await idle(page);
    // the active stone is the first empty one (3); the tray is reached with Tab
    await expect(page.getByTestId('slot-3')).toHaveAttribute('data-active', 'true');
    for (let i = 0; i < 40 && !(await tile(page, 1).evaluate((b) => b === document.activeElement)); i++) await page.keyboard.press('Tab');
    await expect(tile(page, 1)).toBeFocused();
    await act(page, () => page.keyboard.press('Enter'));                       // 12 onto stone 3 (wrong place)
    await expect(stone(page, 3)).toHaveAttribute('data-value', '12');
    await expect(page.getByTestId('slot-5')).toHaveAttribute('data-active', 'true');
    await page.getByTestId('slot-3').focus();
    await page.keyboard.press('ArrowLeft');                                   // ← back to stone 3 (stone 4 is given)
    await expect(page.getByTestId('slot-3')).toHaveAttribute('data-active', 'true');
    await act(page, () => page.keyboard.press('Delete'));                     // its stone goes back to the tray
    await expect(stone(page, 3)).toHaveAttribute('data-value', '');
    await page.keyboard.press('ArrowRight');                                  // → stone 5
    await expect(page.getByTestId('slot-5')).toHaveAttribute('data-active', 'true');
    await tile(page, 1).focus();
    await act(page, () => page.keyboard.press('Enter'));                       // 12 onto stone 5
    await tile(page, 0).focus();
    await act(page, () => page.keyboard.press('Enter'));                       // 8 onto stone 3, the first empty one
    await expect(stone(page, 3)).toHaveAttribute('data-value', '8');
    await expect(stone(page, 5)).toHaveAttribute('data-value', '12');
    await page.getByTestId('check-button').focus();
    await act(page, () => page.keyboard.press('Enter'));
    await success(page);
  });

  test('sir-08: a failed „Sari!” marks the first wrong stone and keeps what was placed; then the right stone wins', async ({ page }) => {
    await openLevel(page, G, 'sir-08');
    await clearLog(page);
    await place(page, 2);                                                     // 31 onto stone 2
    await place(page, 1);                                                     // 15 onto stone 4
    // the nudge lasts about a second: look for it while the feedback plays, not after the queue has emptied
    await idle(page);
    await page.getByTestId('check-button').click();
    await expect(page.getByTestId('retry-nudge')).toBeVisible();
    await idle(page);
    await expect(page.getByTestId('host-state')).toHaveAttribute('data-phase', 'playing');
    await expect(page.getByTestId('slot-2')).toHaveAttribute('data-mark', 'wrong');
    await expect(stone(page, 2)).toHaveAttribute('data-value', '31');
    await expect(stone(page, 4)).toHaveAttribute('data-value', '15');
    expect(await audioLog(page)).toEqual(expect.arrayContaining(['sir.num.11', 'sir.num.12', 'sir.not-yet']));
    await act(page, () => page.getByTestId('slot-2').click());                // 31 goes back; stone 2 stays chosen
    await expect(page.getByTestId('slot-2')).not.toHaveAttribute('data-mark', 'wrong');
    await place(page, 0);                                                     // 13
    await act(page, () => page.getByTestId('check-button').click());
    await success(page);
    const log = await audioLog(page);
    expect(log.indexOf('sir.num.16')).toBeGreaterThan(log.lastIndexOf('sir.num.13'));
  });

  test('sir-03 (live): a wrong stone wobbles and floats back to the tray; the right one completes the row', async ({ page }) => {
    await openLevel(page, G, 'sir-03');
    await place(page, 1);                                                     // 5 does not fit between 2 and 4
    await expect(tile(page, 1)).toBeVisible();
    await expect(stone(page, 2)).toHaveAttribute('data-value', '');
    await expect(page.getByTestId('host-state')).toHaveAttribute('data-phase', 'playing');
    await place(page, 0);
    await success(page);
  });

  test('sir-10: an overshoot asks for another jump; jumping by 2 lands on the carrot', async ({ page }) => {
    await openLevel(page, G, 'sir-10');
    // the nudge lasts about a second: look for it while the feedback plays, not after the queue has emptied
    await idle(page);
    await page.getByTestId('jump-3').click();
    await expect(page.getByTestId('retry-nudge')).toBeVisible();
    await idle(page);
    for (const v of [3, 6, 9]) await expect(page.getByTestId(`landing-${v}`)).toBeVisible();
    await act(page, () => page.getByTestId('jump-2').click());
    await success(page);
  });

  test('sir-13: two different jumps reach twelve; a repeat is noticed and not counted', async ({ page }) => {
    await openLevel(page, G, 'sir-13');
    await act(page, () => page.getByTestId('jump-3').click());
    await expect(page.getByTestId('chip-1')).toHaveText('+3');
    await act(page, () => page.getByTestId('jump-3').click());
    await expect(page.getByTestId('chip-2')).toHaveText('');
    await act(page, () => page.getByTestId('jump-4').click());
    await success(page);
    await expect(page.getByTestId('chip-2')).toHaveText('+4');
  });

  test('sir-14: the wrong stone sinks when tapped and 12 takes its place', async ({ page }) => {
    await openLevel(page, G, 'sir-14');
    await expect(stone(page, 3)).toHaveAttribute('data-value', '13');
    await act(page, () => page.getByTestId('slot-3').click());
    await expect(stone(page, 3)).toHaveAttribute('data-value', '');
    await place(page, 0);
    await act(page, () => page.getByTestId('check-button').click());
    await success(page);
  });

  test('reduced motion: hops are fades and nothing animates for longer than 200 ms', async ({ page }) => {
    test.setTimeout(90_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(() => {
      const w = window as unknown as { __maxAnim: { ms: number; what: string } };
      w.__maxAnim = { ms: 0, what: '' };
      setInterval(() => {
        for (const a of document.getAnimations()) {
          if (a.playState !== 'running') continue;
          const t = a.effect?.getComputedTiming();
          const ms = t?.activeDuration === Infinity ? Infinity : Number(t?.activeDuration ?? 0);
          if (ms > w.__maxAnim.ms) {
            const target = (a.effect as KeyframeEffect | null)?.target as HTMLElement | null;
            w.__maxAnim = { ms, what: `${(a as CSSAnimation).animationName ?? 'waapi'} on ${target?.className || target?.tagName}` };
          }
        }
      }, 50);
    });
    await openLevel(page, G, 'sir-05');
    await place(page, 2);                                                     // 6 onto stone 2: wobbles back
    await place(page, 0);
    await place(page, 1);
    await success(page);
    await page.waitForTimeout(1200);
    await openLevel(page, G, 'sir-13');
    await act(page, () => page.getByTestId('jump-5').click());               // an overshoot
    await playVerified(page, 'sir-13', clickPress);
    await success(page);
    await page.waitForTimeout(1200);
    const max = await page.evaluate(() => (window as unknown as { __maxAnim: { ms: number; what: string } }).__maxAnim);
    expect(max.ms, max.what).toBeLessThanOrEqual(200);
  });

  test('classroom mode: no automatic hint; after two failed runs the Hint button pulses and H shows the hint', async ({ page }) => {
    test.setTimeout(60_000);
    await page.addInitScript(() => {
      localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomMode: true, classroomPromptSeen: true, muted: false }, version: 1 }));   // sound on: the hint is spoken (D-119)
    });
    await openLevel(page, G, 'sir-08');
    await expect(page.locator('html')).toHaveAttribute('data-classroom', 'true');
    await place(page, 2);
    await place(page, 1);
    for (let run = 0; run < 2; run++) await act(page, () => page.getByTestId('check-button').click());
    await expect(page.getByTestId('hint-bubble')).toHaveCount(0);
    await expect(page.getByTestId('hud-hint')).toHaveClass(/pulsing/);
    await clearLog(page);
    await page.keyboard.press('h');
    await expect(page.getByTestId('hint-bubble')).toBeVisible();
    await expect.poll(() => audioLog(page)).toContain('sir-08.hint-1');
  });

  for (const theme of ['light', 'dark', 'contrast'] as const) {
    test(`axe (${theme}): sir-01 playing and in success, sir-10 and sir-14 playing`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.addInitScript((t) => {
        localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { welcomed: true, classroomPromptSeen: true, theme: t }, version: 1 }));
      }, theme);
      await openLevel(page, G, 'sir-01');
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await idle(page);
      expect(await axe(page)).toEqual([]);
      await place(page, 0);
      await success(page);
      expect(await axe(page)).toEqual([]);
      for (const id of ['sir-10', 'sir-14']) {
        await openLevel(page, G, id);
        await idle(page);
        expect(await axe(page), id).toEqual([]);
      }
    });
  }
});

test.describe('tablet', () => {
  test.skip(() => test.info().project.name !== 'tablet', 'touch and all-levels run on the tablet project');
  test.beforeEach(({ page }) => seed(page));

  test('sir-01 by touch: the stone flies to its place, Țup counts 1, 2, 3, 4 and crosses', async ({ page }) => {
    await openLevel(page, G, 'sir-01');
    await clearLog(page);
    const b = (await tile(page, 0).boundingBox())!;
    await act(page, () => page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2));
    await success(page);
    const nums = (await audioLog(page)).filter((id) => id.startsWith('sir.num.'));
    expect(nums.slice(-4)).toEqual(['sir.num.1', 'sir.num.2', 'sir.num.3', 'sir.num.4']);
  });

  for (let n = 1; n <= LEVELS.filter((l) => l.gameId === 'pietrele-lui-tup').length; n++) {   // every level, the new ones of D-120 too
    const id = `sir-${String(n).padStart(2, '0')}`;
    test(`${id}: the verified solution, tapped`, async ({ page }) => {
      test.setTimeout(90_000);
      await openLevel(page, G, id);
      await playVerified(page, id, touchPress as (l: Locator) => Promise<void>);
      await success(page);
    });
  }
});
