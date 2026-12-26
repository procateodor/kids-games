import { test, expect, type Browser, type CDPSession, type Page } from '@playwright/test';
import { seriousViolations as axe } from './support/axe';
import { returningVisit } from './support/visit';

// „În doi”, both at once (screens/Duo/both): one tablet, two games, and two sets of real touch points on the glass at the
// same moment. The hands are the test's own; `?bot=1` plays only where nothing is asked of a hand.

type Seat = 'side' | 'face';
type Side = 'left' | 'right';
type Spot = readonly [x: number, y: number];

async function tablet(browser: Browser, baseURL: string | undefined, width = 1024, height = 768) {
  const context = await browser.newContext({ baseURL, locale: 'ro-RO', viewport: { width, height }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await returningVisit(page);
  await page.addInitScript(() => localStorage.setItem('poiana.settings.v1', JSON.stringify({ state: { classroomPromptSeen: true, soundAsked: 3 }, version: 1 })));
  return { context, page, hands: new Hands(await context.newCDPSession(page)) };
}

/** Fingers on the glass, told apart by their number: each lands, moves and lifts while the others stay as they are. */
class Hands {
  private down = new Map<number, Spot>();
  constructor(private cdp: CDPSession) {}
  private send(type: 'touchStart' | 'touchMove' | 'touchEnd') {
    return this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...this.down].map(([id, [x, y]]) => ({ id, x, y })) });
  }
  async land(spots: Record<number, Spot>) { for (const [id, at] of Object.entries(spots)) this.down.set(Number(id), at); await this.send('touchStart'); }
  async slide(spots: Record<number, Spot>, steps = 6) {
    const from = new Map(this.down);
    for (let i = 1; i <= steps; i++) {
      for (const [id, [x, y]] of Object.entries(spots)) { const [a, b] = from.get(Number(id))!; this.down.set(Number(id), [a + ((x - a) * i) / steps, b + ((y - b) * i) / steps]); }
      await this.send('touchMove');
    }
  }
  /** All of them at once. */
  async lift() { this.down.clear(); await this.send('touchEnd'); }
}

/** Where a thing truly is on the glass: the far half is turned round, and tells the page of itself as if it were not. */
async function spot(page: Page, side: Side, what: string): Promise<Spot> {
  return page.locator(`[data-half="${side}"] ${what}`).first().evaluate((el) => {
    let [x, y] = [0, 0];
    const half = el.closest<HTMLElement>('[data-half]')!;
    const [r, h] = [el.getBoundingClientRect(), half.getBoundingClientRect()];
    [x, y] = [r.x + r.width / 2, r.y + r.height / 2];
    if (getComputedStyle(half).rotate === '180deg') [x, y] = [2 * h.x + h.width - x, 2 * h.y + h.height - y];
    return [x, y] as const;
  });
}

async function sitDown(page: Page, seat: Seat, query: string, game = 'goana') {
  await page.goto(`/joaca/${game}/in-doi?${query}`);
  await page.locator(`[data-when="${seat}"]`).tap();
  await page.getByRole('button', { name: /^Întrecere/ }).tap();
}
const waits = (page: Page) => expect(page.locator('[data-half="left"] [data-duo-pond="ready"]')).toBeVisible({ timeout: 10_000 });
/** Both press their own key at the same moment, two fingers on the glass. */
async function bothReady(page: Page, hands: Hands) {
  await waits(page);
  await page.waitForTimeout(600); // (a press as the key comes up belongs to the game before)
  await hands.land({ 1: await spot(page, 'left', '[data-ready]'), 2: await spot(page, 'right', '[data-ready]') });
  await hands.lift();
  await expect(page.locator('[data-duo-pond]')).toHaveCount(0);
}
const board = (page: Page, side: Side) => page.locator(`[data-half="${side}"] canvas[role="img"]`);
const playing = async (page: Page) => { for (const side of ['left', 'right'] as const) await expect(page.locator(`[data-half="${side}"]`).getByRole('button', { name: 'Pauză' }).first()).toBeVisible(); };

for (const seat of ['side', 'face'] as const) {
  test(`two hands at the same moment, each in its own half, one of them sliding over the middle (${seat})`, async ({ browser, baseURL }) => {
    const { context, page, hands } = await tablet(browser, baseURL);
    await sitDown(page, seat, 'turn=30');
    await bothReady(page, hands);
    await playing(page);
    await page.waitForTimeout(2600);
    const [left, right] = [await spot(page, 'left', '[data-board-box]'), await spot(page, 'right', '[data-board-box]')];
    // the left child's finger goes right, far into the other half; the right child's goes to their own left meanwhile
    const theirLeft = seat === 'face' ? 1 : -1;
    const over: Spot = seat === 'side' ? [right[0], left[1]] : [left[0] + 120, right[1]];
    await hands.land({ 1: left, 2: right });
    await hands.slide({ 1: [left[0] + 60, left[1]], 2: [right[0] + theirLeft * 60, right[1]] });
    await hands.slide({ 1: over });
    await hands.lift();
    // one pause for both, however it is asked for
    const keys = { 1: await spot(page, 'left', 'button[aria-label="Pauză"]'), 2: await spot(page, 'right', 'button[aria-label="Pauză"]') };
    await hands.land(keys);
    await hands.lift();
    await expect(page.locator('[data-duo-ask="pause"]')).toHaveCount(seat === 'face' ? 2 : 1);
    if (seat === 'side') await expect(board(page, 'left')).toHaveAttribute('aria-label', /în pauză\. \S+ aleargă pe dreapta/);
    else await expect(board(page, 'left')).toHaveAttribute('aria-label', /în pauză/);
    await expect(board(page, 'right')).toHaveAttribute('aria-label', /în pauză\. \S+ aleargă pe stânga/);
    await context.close();
  });
}

test('a round from the first press to the picnic, with nothing written in anybody’s record', async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL);
  const kept = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => !/duo|settings/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])));
  await sitDown(page, 'side', 'bot=1&turn=1&played=4', 'sarpele');
  const before = await kept();
  await bothReady(page, hands);
  await expect(page.locator('[data-duo-done]')).toHaveCount(2, { timeout: 15_000 });
  await expect(page.locator('[data-praise]')).toHaveCount(2, { timeout: 15_000 });
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  // (the last page is of a whole screen again: what is asked of the window is asked of the window)
  expect(await page.evaluate(() => [matchMedia('(min-width: 1000px)').matches, document.documentElement.style.getPropertyValue('--half-w')])).toEqual([true, '']);
  expect(await kept()).toBe(before);
  await context.close();
});

test('turning the tablet makes both wait, loses nothing, and sits them the way that suits it', async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL);
  await sitDown(page, 'side', 'bot=1&turn=30', 'sarpele');
  await bothReady(page, hands);
  await page.waitForTimeout(3500);
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(page.locator('[data-duo-ask="pause"]').first()).toBeVisible();
  await expect(page.locator('[data-duo-both]')).toHaveAttribute('data-duo-both', 'face');
  const score = () => board(page, 'left').getAttribute('aria-label');
  const was = await score();
  await page.waitForTimeout(500);
  expect(await score()).toBe(was);
  // the other way of sitting is one press away, and the ghost has its switch
  await page.locator('[data-seat="side"]').first().tap();
  await expect(page.locator('[data-duo-both]')).toHaveAttribute('data-duo-both', 'side');
  await expect(page.locator('[data-duo-ask] [data-ghosts]')).toBeChecked();
  await page.locator('[data-duo-ask] [data-ghosts]').tap();
  await expect(page.locator('[data-duo-ask] [data-ghosts]')).not.toBeChecked();
  await page.locator('[data-go]').tap();
  await expect(page.locator('[data-duo-ask]')).toHaveCount(0);
  await expect.poll(score, { timeout: 8000 }).not.toBe(was);
  await context.close();
});

test('one keyboard: WASD steer the left half, the arrows the right one, Escape is for both', async ({ page }) => {
  await returningVisit(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/joaca/goana/in-doi?turn=30');
  await expect(page.locator('[data-when="face"]')).toHaveCount(0);
  await page.locator('[data-when="side"]').click();
  await page.getByRole('button', { name: /^Întrecere/ }).click();
  await waits(page);
  await page.keyboard.press('d');
  await expect(page.locator('[data-ready="left"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-ready="right"]')).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('[data-duo-pond]')).toHaveCount(0);
  await page.waitForTimeout(2600);
  await page.keyboard.press('a');
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(100);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(board(page, 'left')).toHaveAttribute('aria-label', /pe stânga/);
  await expect(board(page, 'right')).toHaveAttribute('aria-label', /pe dreapta/);
  // Tab stays among the panel's keys; Escape goes on
  for (let i = 0; i < 8; i++) await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('[data-duo-ask]'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a phone takes turns, as before', async ({ browser, baseURL }) => {
  const { context, page } = await tablet(browser, baseURL, 390, 844);
  await page.goto('/joaca/sarpele/in-doi');
  await expect(page.getByRole('button', { name: /^Întrecere/ })).toBeVisible();
  await expect(page.locator('[data-when]')).toHaveCount(0);
  await context.close();
});

test('axe: the choice, the two that wait, and the pause of both', async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL, 768, 1024);
  await page.goto('/joaca/sarpele/in-doi?bot=1&turn=30');
  await page.locator('[data-when="face"]').tap();
  await page.waitForTimeout(400);
  expect(await axe(page)).toEqual([]);
  await page.getByRole('button', { name: /^Împreună/ }).tap();
  await waits(page);
  await page.waitForTimeout(600);
  expect(await axe(page)).toEqual([]);
  await bothReady(page, hands);
  await page.waitForTimeout(3000);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(600);
  expect(await axe(page)).toEqual([]);
  await context.close();
});
