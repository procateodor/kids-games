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
  /** The hands' own clock, in seconds, where a test says how long a press takes: on a busy machine it would last as long as the machine does. */
  clock: number | null = null;
  constructor(private cdp: CDPSession) {}
  private send(type: 'touchStart' | 'touchMove' | 'touchEnd') {
    return this.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...this.down].map(([id, [x, y]]) => ({ id, x, y })), ...(this.clock === null ? {} : { timestamp: (this.clock += 0.02) }) });
  }
  async land(spots: Record<number, Spot>) { for (const [id, at] of Object.entries(spots)) this.down.set(Number(id), at); await this.send('touchStart'); }
  async slide(spots: Record<number, Spot>, steps = 6) {
    const from = new Map(this.down);
    for (let i = 1; i <= steps; i++) {
      for (const [id, [x, y]] of Object.entries(spots)) { const [a, b] = from.get(Number(id))!; this.down.set(Number(id), [a + ((x - a) * i) / steps, b + ((y - b) * i) / steps]); }
      await this.send('touchMove');
    }
  }
  /** One of them, while the others stay. */
  async raise(id: number) { const [x, y] = this.down.get(id)!; this.down.delete(id); await this.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ id, x, y }] }); }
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
/** Both runs are under way: each board tells of points already. */
const running = async (page: Page) => { for (const side of ['left', 'right'] as const) await expect(board(page, side)).toHaveAttribute('aria-label', /Scor [1-9]/, { timeout: 12_000 }); };
const playing = (page: Page) => expect(page.getByRole('button', { name: 'Pauză' })).toHaveCount(1);

for (const seat of ['side', 'face'] as const) {
  test(`two hands at the same moment, each in its own half, one of them sliding over the middle (${seat})`, async ({ browser, baseURL }) => {
    const { context, page, hands } = await tablet(browser, baseURL);
    await sitDown(page, seat, 'turn=30');
    await bothReady(page, hands);
    await playing(page);
    await running(page);
    const [left, right] = [await spot(page, 'left', '[data-board-box]'), await spot(page, 'right', '[data-board-box]')];
    // the left child's finger goes right, far into the other half; the right child's goes to their own left meanwhile
    const theirLeft = seat === 'face' ? 1 : -1;
    const over: Spot = seat === 'side' ? [right[0], left[1]] : [left[0] + 120, right[1]];
    await hands.land({ 1: left, 2: right });
    await hands.slide({ 1: [left[0] + 60, left[1]], 2: [right[0] + theirLeft * 60, right[1]] });
    await hands.slide({ 1: over });
    await hands.lift();
    // one pause for both, however it is asked for
    // (two fingers a moment apart on its one key, on the line between them)
    const key = await page.locator('[data-duo-pause]').boundingBox();
    const [x, y] = [key!.x + key!.width / 2, key!.y + key!.height / 2];
    await hands.land({ 1: [x - 12, y] });
    await page.waitForTimeout(60);
    await hands.land({ 2: [x + 12, y] });
    await hands.lift();
    await expect(page.locator('[data-duo-ask="pause"]')).toHaveCount(seat === 'face' ? 2 : 1);
    if (seat === 'side') await expect(board(page, 'left')).toHaveAttribute('aria-label', /în pauză\. \S+ aleargă pe dreapta/);
    else await expect(board(page, 'left')).toHaveAttribute('aria-label', /în pauză/);
    await expect(board(page, 'right')).toHaveAttribute('aria-label', /în pauză\. \S+ aleargă pe stânga/);
    await context.close();
  });
}

/** The one pause of both, by its key. */
const pauseOf = async (page: Page, seat: Seat) => { await page.locator('[data-duo-pause]').tap(); await expect(page.locator('[data-duo-ask="pause"]')).toHaveCount(seat === 'face' ? 2 : 1); };
for (const seat of ['side', 'face'] as const) {
  test(`autostrada: each hand turns its own car, and to its own right and left (${seat})`, async ({ browser, baseURL }) => {
    const { context, page, hands } = await tablet(browser, baseURL);
    await sitDown(page, seat, 'turn=30', 'autostrada');
    await bothReady(page, hands);
    await playing(page);
    const [left, right] = [await spot(page, 'left', '[data-board-box]'), await spot(page, 'right', '[data-board-box]')];
    const theirLeft = seat === 'face' ? 1 : -1;
    // (the game takes a finger from the end of the 3-2-1 on; from the middle of three lanes the outer one is as far as it goes)
    await expect(async () => {
      await hands.land({ 1: left, 2: right });
      await hands.slide({ 1: [left[0] + 60, left[1]], 2: [right[0] + theirLeft * 60, right[1]] });
      await hands.lift();
      await expect(board(page, 'left')).toHaveAttribute('aria-label', /Mașina este pe banda 3 /, { timeout: 700 });
    }).toPass({ timeout: 12_000 });
    await pauseOf(page, seat);
    await expect(board(page, 'left')).toHaveAttribute('aria-label', /în pauză\. Mașina este pe banda 3 /);
    await expect(board(page, 'right')).toHaveAttribute('aria-label', /în pauză\. Mașina este pe banda 1 /);
    await context.close();
  });
  test(`norisor: one taps their cloud up beside a palm that rests on the other's half (${seat})`, async ({ browser, baseURL }) => {
    const { context, page, hands } = await tablet(browser, baseURL);
    await sitDown(page, seat, 'turn=30', 'norisor');
    await bothReady(page, hands);
    await playing(page);
    await page.waitForTimeout(6000);
    const [left, right] = [await spot(page, 'left', '[data-board-box]'), await spot(page, 'right', '[data-board-box]')];
    await hands.land({ 9: right });
    await page.waitForTimeout(1200);
    for (let i = 0; i < 16; i++) { await hands.land({ 1: left }); await hands.raise(1); await page.waitForTimeout(70); }
    await pauseOf(page, seat);
    await expect(board(page, 'left')).toHaveAttribute('aria-label', /în pauză\. Nori este (sus|la mijlocul cerului)/);
    await expect(board(page, 'right')).toHaveAttribute('aria-label', /în pauză\. Nori este jos/);
    await hands.lift();
    await context.close();
  });
}

for (const game of ['bolidul', 'racheta']) for (const seat of ['side', 'face'] as const) {
  test(`${game}: four thumbs held down at once, one of them lifted, and each thruster is still its own child's (${seat})`, async ({ browser, baseURL }) => {
    const { context, page, hands } = await tablet(browser, baseURL);
    await sitDown(page, seat, 'turn=30', game);
    await bothReady(page, hands);
    const keys = [['left', 'left'], ['left', 'right'], ['right', 'left'], ['right', 'right']] as const;
    const fires = () => Promise.all(keys.map(([side, way]) => page.locator(`[data-half="${side}"] [data-thruster="${way}"]`).getAttribute('aria-pressed'))).then((all) => all.map((on) => on === 'true'));
    const at = await Promise.all(keys.map(([side, way]) => spot(page, side, `[data-thruster="${way}"]`)));
    await page.waitForTimeout(3600);
    await hands.land({ 1: at[0]!, 2: at[1]!, 3: at[2]!, 4: at[3]! });
    await expect.poll(fires).toEqual([true, true, true, true]);
    // (thumbs that rest there for long never lie quite still)
    for (let i = 0; i < 6; i++) { await hands.slide(Object.fromEntries(at.map(([x, y], k) => [k + 1, [x + (i % 2 ? 9 : -9), y + (i % 3) * 5] as const])), 2); await page.waitForTimeout(250); }
    expect(await fires()).toEqual([true, true, true, true]);
    await hands.raise(3);
    await expect.poll(fires).toEqual([true, true, false, true]);
    await hands.raise(2);
    await expect.poll(fires).toEqual([true, false, false, true]);
    if (game === 'bolidul') {
      // the left child's left thruster sends their car to their right, the right child's right one theirs to their left
      await page.waitForTimeout(900);
      await pauseOf(page, seat);
      await expect(board(page, 'left')).toHaveAttribute('aria-label', /în pauză\. .*dreapta/);
      await expect(board(page, 'right')).toHaveAttribute('aria-label', /în pauză\. .*stânga/);
      // (the thumbs lift while the game waits, and nothing is still held as it goes on)
      await hands.lift();
      await page.locator('[data-go]').first().tap();
      await expect(page.locator('[data-duo-ask]')).toHaveCount(0);
    } else await hands.lift();
    await expect.poll(fires).toEqual([false, false, false, false]);
    await context.close();
  });
}

/** Where a child's own figure is across its board, 0 to 1: by the ribbon or the bands in the child's colour, which the canvas holds nowhere else so low. */
const figureAt = (page: Page, side: Side) => board(page, side).evaluate((canvas, colour) => {
  const { width, height } = canvas as HTMLCanvasElement;
  const probe = document.createElement('canvas').getContext('2d')!;
  probe.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(colour).trim();
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  const top = Math.floor(height * 0.6);
  const { data } = (canvas as HTMLCanvasElement).getContext('2d')!.getImageData(0, top, width, height - top);
  let [sum, n] = [0, 0];
  for (let i = 0; i < data.length; i += 4) if (data[i] === r && data[i + 1] === g && data[i + 2] === b) { sum += (i / 4) % width; n++; }
  return n > 20 ? sum / n / width : null;
}, side === 'left' ? '--color-blue-500' : '--color-orange-500');

for (const game of ['culesul', 'zidul']) for (const seat of ['side', 'face'] as const) {
  test(`${game}: a finger each drags its own, also from beyond the middle, and is let go of there (${seat})`, async ({ browser, baseURL }) => {
    const { context, page, hands } = await tablet(browser, baseURL, ...(seat === 'side' ? [1024, 768] as const : [768, 1024] as const));
    await sitDown(page, seat, 'turn=60', game);
    await bothReady(page, hands);
    await playing(page);
    const [left, right] = [await spot(page, 'left', '[data-board-box]'), await spot(page, 'right', '[data-board-box]')];
    const theirRight = seat === 'face' ? -1 : 1;
    // (the game takes a finger from the end of the 3-2-1 on)
    await expect.poll(async () => { await hands.land({ 1: left }); await hands.slide({ 1: [left[0] - 90, left[1]] }, 2); await hands.lift(); return figureAt(page, 'left'); }, { timeout: 12_000 }).toBeLessThan(0.45);
    await hands.land({ 1: left, 2: right });
    await hands.slide({ 2: [right[0] - theirRight * 140, right[1]] });
    // the left child's goes on into the other half: far to the right there, or up over the line
    await hands.slide({ 1: seat === 'side' ? [right[0] + 60, left[1]] : [left[0] + 160, right[1]] });
    await expect.poll(() => figureAt(page, 'left')).toBeGreaterThan(0.65);
    await expect.poll(() => figureAt(page, 'right')).toBeLessThan(0.38);
    // it lifts out there, and the next one steers at once, while the other's stays down
    await hands.raise(1);
    await hands.land({ 3: [left[0] - 120, left[1]] });
    await expect.poll(() => figureAt(page, 'left')).toBeLessThan(0.38);
    expect(await figureAt(page, 'right')).toBeLessThan(0.38);
    await hands.lift();
    await context.close();
  });
}

const label = async (page: Page, side: Side) => (await board(page, side).getAttribute('aria-label')) ?? '';

for (const seat of ['side', 'face'] as const) test(`cartitele: the same mole for both, tickled by a finger each at the same moment (${seat})`, async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL, ...(seat === 'side' ? [1024, 768] as const : [768, 1024] as const));
  await sitDown(page, seat, 'turn=60', 'cartitele');
  await bothReady(page, hands);
  await playing(page);
  const boxes = { left: await spot(page, 'left', '[data-board-box]'), right: await spot(page, 'right', '[data-board-box]') };
  const size = await page.locator('[data-half="left"] [data-board-box]').evaluate((el) => { const r = el.getBoundingClientRect(); return { w: r.width, h: r.height }; });
  // where a burrow is: six of them, three across, in the middle of what the fence and the carrots leave (render/renderer.ts)
  const strip = Math.min(84, Math.max(40, size.h * 0.15));
  const fence = Math.min(26, Math.max(10, size.h * 0.05));
  let high = (size.h - strip - fence) / 2;
  const wide = Math.min(size.w / 3, high * (size.h < 420 ? 2 : 1.45));
  high = Math.min(high, wide * 1.6);
  const burrow = (side: Side, n: number): Spot => {
    const [dx, dy] = [((n % 3) - 1) * wide, fence + (size.h - strip - fence) / 2 + (Math.floor(n / 3) - 0.5) * high - size.h / 2];
    const turned = seat === 'face' && side === 'right' ? -1 : 1;
    return [boxes[side][0] + dx * turned, boxes[side][1] + dy * turned];
  };
  // both gardens have the same mole up in the same burrow
  let hole = '';
  await expect.poll(async () => { const up = await Promise.all((['left', 'right'] as const).map(async (side) => /Cârtiță la vizuina (\d)/.exec(await label(page, side))?.[1])); hole = up[0] && up[0] === up[1] ? up[0] : ''; return hole; }, { timeout: 15_000 }).not.toBe('');
  await hands.land({ 1: burrow('left', Number(hole) - 1), 2: burrow('right', Number(hole) - 1) });
  for (const side of ['left', 'right'] as const) await expect(board(page, side)).toHaveAttribute('aria-label', /Scor 10\./);
  await hands.lift();
  await context.close();
});

/** A child's taps are not a clock's: on an even beat the next plank was let go at the same place beside the tower each time, just as it came in, for as long as the check lasted. */
const UNEVEN = [700, 1500, 1100, 1900, 700, 1500, 1100, 1900, 700, 1500, 1100, 1900, 700, 1500, 1100, 1900];
for (const seat of ['side', 'face'] as const) test(`turnul: a tap each at the same moment, anywhere, lets both planks go; nobody runs out of planks (${seat})`, async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL, ...(seat === 'side' ? [1024, 768] as const : [768, 1024] as const));
  await sitDown(page, seat, 'turn=60', 'turnul');
  await bothReady(page, hands);
  await playing(page);
  const [left, right] = [await spot(page, 'left', '[data-board-box]'), await spot(page, 'right', '[data-board-box]')];
  // (one finger lies still on the glass all the while: the taps beside it count)
  await hands.land({ 9: [left[0] - 60, left[1]] });
  const floors = async (side: Side) => Number(/Turnul\. (\d+)/.exec(await label(page, side))?.[1] ?? 0);
  await expect.poll(async () => { await hands.land({ 1: left, 2: right }); await hands.raise(1); await hands.raise(2); return Math.min(await floors('left'), await floors('right')); }, { timeout: 20_000, intervals: UNEVEN }).toBeGreaterThan(1);
  await hands.lift();
  await context.close();
});

for (const seat of ['side', 'face'] as const) test(`dealuri: a thumb each on the gas at the same moment; each drives its own car, and the other is seen (${seat})`, async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL, ...(seat === 'side' ? [1024, 768] as const : [768, 1024] as const));
  await sitDown(page, seat, 'turn=60', 'dealuri');
  await bothReady(page, hands);
  await playing(page);
  const gas = { left: await spot(page, 'left', '[data-pedal="gas"]'), right: await spot(page, 'right', '[data-pedal="gas"]') };
  const gasKey = (side: Side) => page.locator(`[data-half="${side}"] [data-pedal="gas"]`);
  const metres = async (side: Side) => Number(/Mașina a mers (\d+)/.exec(await label(page, side))?.[1] ?? 0);
  await hands.land({ 1: gas.left });
  await expect(gasKey('left')).toHaveAttribute('aria-pressed', 'true');
  await expect(gasKey('right')).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => metres('left'), { timeout: 10_000 }).toBeGreaterThan(2);
  expect(await metres('right')).toBe(0);
  // … and the other child's thumb lets go of nothing of the first one's
  await hands.land({ 2: gas.right });
  for (const side of ['left', 'right'] as const) await expect(gasKey(side)).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => metres('right'), { timeout: 10_000 }).toBeGreaterThan(2);
  await hands.lift();
  await context.close();
});

for (const seat of ['side', 'face'] as const) test(`bulele: both aim and let go at the same moment, one with the finger over the middle by then (${seat})`, async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL, ...(seat === 'side' ? [1024, 768] as const : [768, 1024] as const));
  await sitDown(page, seat, 'turn=60', 'bulele');
  await bothReady(page, hands);
  await playing(page);
  const [left, right] = [await spot(page, 'left', '[data-board-box]'), await spot(page, 'right', '[data-board-box]')];
  const pond = async (side: Side) => /în ciorchine/.test(await label(page, side)) ? /Bulele\. (.*?) în ciorchine/.exec(await label(page, side))![1]! : '';
  // (the left child's finger ends in the other's half: it is still the left one's bubble; tried again until the countdown is over)
  await expect(async () => {
    await hands.land({ 1: left, 2: right });
    await hands.slide({ 1: seat === 'side' ? [right[0] - 200, left[1]] : [left[0] + 60, right[1] + 150], 2: [right[0] + 30, right[1]] }, 6);
    const held = [await pond('left'), await pond('right')];
    await hands.lift();
    await page.waitForTimeout(1800);
    expect([await pond('left') !== held[0], await pond('right') !== held[1]]).toEqual([true, true]);
  }).toPass({ timeout: 20_000 });
  await context.close();
});

for (const seat of ['side', 'face'] as const) test(`livada: both swap at the same moment, each on their own crate, also where the finger ends over the middle (${seat})`, async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL, ...(seat === 'side' ? [1024, 768] as const : [768, 1024] as const));
  await sitDown(page, seat, 'turn=60', 'livada');
  await bothReady(page, hands);
  await playing(page);
  const points = async (side: Side) => Number(/Scor (\d+)/.exec(await label(page, side))![1]);
  const box = { left: await spot(page, 'left', '[data-board-box]'), right: await spot(page, 'right', '[data-board-box]') };
  // (the same crate at first for both: drags over its rows, the far child's turned round, until each has picked something)
  const turned = seat === 'face' ? -1 : 1;
  let k = 0;                                                  // (goes on from pass to pass: the same drags on a crate that did not change find nothing again)
  await expect(async () => {
    for (const end = k + 14; k < end && !(await points('left') && await points('right')); k++) {
      const [x, y] = [(k % 5) * 58 - 120, (k % 4) * 58 - 60];
      const [a, b]: [Spot, Spot] = [[box.left[0] + x, box.left[1] + y], [box.right[0] + turned * x, box.right[1] + turned * y]];
      await hands.land({ 1: a, 2: b });
      await hands.slide({ 1: k % 2 ? [a[0] + 60, a[1]] : [a[0], a[1] + 60], 2: k % 2 ? [b[0] + turned * 60, b[1]] : [b[0], b[1] + turned * 60] }, 4);
      await hands.lift();
      await page.waitForTimeout(500);
    }
    expect([await points('left') > 0, await points('right') > 0]).toEqual([true, true]);
  }).toPass({ timeout: 25_000 });
  // a drag from the inner column into the other's half counts at home, and moves nothing there
  // (what still falls has come to rest: a lucky crate goes on picking for longer than any fixed wait)
  let was = '';
  await expect(async () => { const now = `${await points('left')} ${await points('right')}`; const rests = now === was; was = now; expect(rests).toBe(true); }).toPass({ timeout: 30_000, intervals: [2000] });
  const theirs = await points('right');
  await hands.land({ 1: [box.left[0] + (seat === 'side' ? 200 : 0), box.left[1]] });
  await hands.slide({ 1: seat === 'side' ? [box.right[0] - 150, box.left[1]] : [box.left[0], box.right[1]] }, 6);
  await hands.lift();
  await page.waitForTimeout(900);
  expect(await points('right')).toBe(theirs);
  await context.close();
});

test('a round from the first press to the picnic, with nothing written in anybody’s record', async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL);
  const kept = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => /^poiana\.(gamification|hub|progress|avatar|goana|album)\./.test(k)).sort().map((k) => [k, localStorage.getItem(k)])));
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

test('palms, ten fingers, a tablet turned twice, the app away and back: nobody presses for the other, and nothing hangs', async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL);
  // every finger that comes down is counted until it lifts, and where it was heard
  await page.addInitScript(() => {
    const seen = { down: new Map<number, Element | null>(), lost: 0, astray: 0 };
    Object.assign(window, { seen });
    const half = (e: Event) => (e.target as Element).closest?.('[data-half]') ?? null;
    addEventListener('pointerdown', (e) => { seen.down.set(e.pointerId, half(e)); }, true);
    addEventListener('pointermove', (e) => { const at = seen.down.get(e.pointerId); if (at && half(e) && half(e) !== at) seen.astray++; }, true);
    for (const type of ['pointerup', 'pointercancel']) addEventListener(type, (e) => { const { pointerId } = e as PointerEvent; if (!seen.down.has(pointerId)) seen.lost++; seen.down.delete(pointerId); }, true);
  });
  await sitDown(page, 'side', 'turn=60');
  await bothReady(page, hands);
  await running(page);
  const [left, right] = [await spot(page, 'left', '[data-board-box]'), await spot(page, 'right', '[data-board-box]')];
  // a palm rests in each half, and ten fingers slide about over it and across the middle
  const ten = (dx: number, dy: number) => Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, [(i % 2 ? right : left)[0] + (i - 5) * 18 + dx * (i % 3), left[1] - 60 + i * 14 + dy] as const]));
  for (let round = 0; round < 3; round++) {
    await hands.land(ten(0, 0));
    await hands.slide(ten(90 - round * 90, 20), 4);
    await hands.lift();
  }
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.setViewportSize({ width: 1024, height: 768 });
  // (what an app sent away hears)
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); Reflect.deleteProperty(document, 'visibilityState'); document.dispatchEvent(new Event('visibilitychange')); });
  await expect(page.locator('[data-duo-ask="pause"]')).toHaveCount(1);
  await expect(page.locator('[data-duo-both]')).toHaveAttribute('data-duo-both', 'side');
  await page.locator('[data-go]').tap();
  await expect(page.locator('[data-duo-ask]')).toHaveCount(0);
  await page.waitForTimeout(2600);
  // and one finger still steers its own half
  await hands.land({ 1: right });
  await hands.slide({ 1: [right[0] + 70, right[1]] });
  await hands.lift();
  await page.waitForTimeout(100);
  await page.locator('[data-duo-pause]').tap();
  await expect(board(page, 'right')).toHaveAttribute('aria-label', /în pauză/);
  expect(await page.evaluate(() => { const { seen } = window as unknown as { seen: { down: Map<number, unknown>; lost: number; astray: number } }; return { down: seen.down.size, lost: seen.lost, astray: seen.astray }; })).toEqual({ down: 0, lost: 0, astray: 0 });
  await context.close();
});

test('a small finger that slides as it presses still presses, on both sides of a tablet that lies between two', async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL, 768, 1024);
  await sitDown(page, 'face', 'turn=60', 'sarpele');
  await bothReady(page, hands);
  for (const side of ['left', 'right'] as const) {
    const key = page.locator(`[data-half="${side}"] [data-sound-key]`);
    const was = await key.getAttribute('aria-label');
    const [x, y] = await spot(page, side, '[data-sound-key]');
    // (a press of a sixth of a second: one of more than half a second is no tap, app/press.ts)
    hands.clock = Date.now() / 1000;
    await hands.land({ 1: [x - 10, y] });
    await hands.slide({ 1: [x + 10, y] });
    await expect(key, side).toHaveAttribute('data-pressed', 'true');
    await hands.lift();
    await expect(key, side).not.toHaveAttribute('aria-label', was!);
  }
  await context.close();
});

// (a test for each way of sitting: the four in one were four matches set up one after the other, and ran out of time on a busy machine)
for (const game of ['sarpele', 'goana', 'autostrada', 'bolidul', 'racheta', 'norisor', 'zidul', 'culesul', 'cartitele', 'turnul', 'dealuri', 'bulele', 'livada']) {
  for (const [seat, width, height] of [['side', 1024, 768], ['side', 1180, 820], ['face', 768, 1024], ['face', 1180, 820]] as const) {
    test(`the keys of the two lie at least 48 px apart over the middle, and there is one pause for both, over nothing of theirs: ${game}, ${seat} ${width}×${height}`, async ({ browser, baseURL }) => {
      const { context, page, hands } = await tablet(browser, baseURL, width, height);
      await sitDown(page, seat, 'turn=60', game);
      await bothReady(page, hands);
      await page.waitForTimeout(600);
      const gap = await page.evaluate((seat) => {
        // where each truly is: the far half's own answers are turned back
        const rects = (side: string) => {
          const half = document.querySelector(`[data-half="${side}"]`)!;
          const h = half.getBoundingClientRect();
          return [...half.querySelectorAll('button')].filter((b) => b.checkVisibility({ visibilityProperty: true })).map((b) => { const r = b.getBoundingClientRect(); return seat === 'face' && side === 'right' ? new DOMRect(2 * h.x + h.width - r.right, 2 * h.y + h.height - r.bottom, r.width, r.height) : r; });
        };
        return Math.min(...rects('left').flatMap((a) => rects('right').map((b) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom)))));
      }, seat);
      expect(gap, seat).toBeGreaterThanOrEqual(48);
      // the pause key lies over nothing of either bar
      const under = await page.evaluate((seat) => {
        const key = document.querySelector('[data-duo-pause]')!.getBoundingClientRect();
        const seen: string[] = [];
        for (const half of document.querySelectorAll<HTMLElement>('[data-half]')) for (const el of half.querySelectorAll<HTMLElement>('[data-hud] button, [data-duo-bar] > *, [data-hud] [data-slot], [data-pills] > *')) {
          if (!el.checkVisibility({ visibilityProperty: true })) continue;
          const h = half.getBoundingClientRect();
          let r = el.getBoundingClientRect();
          if (seat === 'face' && half.dataset.half === 'right') r = new DOMRect(2 * h.x + h.width - r.right, 2 * h.y + h.height - r.bottom, r.width, r.height);
          if (r.width && r.left < key.right && r.right > key.left && r.top < key.bottom && r.bottom > key.top) seen.push(`${half.dataset.half} ${el.getAttribute('aria-label') ?? el.textContent}`);
        }
        return seen;
      }, seat);
      expect(under, `${seat} ${width}`).toEqual([]);
      await expect(page.getByRole('button', { name: 'Pauză' })).toHaveCount(1);
      await context.close();
    });
  }
}

const scaleOf = (page: Page) => page.evaluate(() => +window.visualViewport!.scale.toFixed(2));
/** A finger of each slides away from the other's: how much larger the page is then. */
const slideApart = async (page: Page, hands: Hands) => {
  await hands.land({ 1: [360, 460], 2: [660, 460] });
  await hands.slide({ 1: [240, 460], 2: [780, 460] }, 8);
  await hands.lift();
  await page.waitForTimeout(250);
  return scaleOf(page);
};
test('two children who slide a finger at the same moment never enlarge the page: from the set-up to the pause', async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL);
  const scale = () => scaleOf(page);
  const apart = () => slideApart(page, hands);
  // (such fingers do enlarge a page of the app: whoever needs it larger has it so)
  await page.goto('/jocuri/in-doi');
  await expect(page.locator('h1')).toBeVisible();
  expect(await apart()).toBeGreaterThan(1.2);
  // (a page already enlarged is whole again where the two sit down)
  await page.getByRole('link', { name: /^Goana/ }).evaluate((a: HTMLElement) => a.click());
  await expect(page.locator('[data-duo="setup"]')).toBeVisible();
  await expect.poll(scale, 'come to it enlarged').toBe(1);
  await page.goto('/joaca/goana/in-doi?bot=1&turn=30');
  await page.locator('[data-when="side"]').tap();
  await expect(page.locator('[data-ghosts]')).toBeVisible();
  expect(await apart(), 'set-up').toBe(1);
  await page.getByRole('button', { name: /^Întrecere/ }).tap();
  await waits(page);
  expect(await apart(), 'ready?').toBe(1);
  await bothReady(page, hands);
  await running(page);
  expect(await apart(), 'play').toBe(1);
  await page.locator('[data-duo-pause]').tap();
  await page.waitForTimeout(400);
  expect(await apart(), 'pause').toBe(1);
  await context.close();
});
test('… nor at the end of a match', async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL);
  await sitDown(page, 'side', 'bot=1&turn=1&played=4');
  await bothReady(page, hands);
  await expect(page.locator('[data-praise]').first()).toBeVisible({ timeout: 15_000 });
  expect(await slideApart(page, hands)).toBe(1);
  await context.close();
});

test('the browser’s own Back asks both first, and leaves the second time', async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL);
  const back = () => page.evaluate(() => { history.back(); });
  const asks = (what: string) => expect(page.locator(`[data-duo-ask="${what}"]`)).toHaveCount(1);
  await page.goto('/jocuri/in-doi');
  await page.getByRole('link', { name: /^Goana/ }).tap();
  await page.locator('[data-when="side"]').tap();
  const steps = await page.evaluate(() => history.length);
  // (on a slow tablet: the page may hear of a step only after the next one, and then nobody was asked)
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 8 });
  await page.getByRole('button', { name: /^Întrecere/ }).tap();
  await expect(page.locator('[data-duo-pond]').first()).toBeVisible();
  await page.waitForTimeout(300);
  // while they sit down: „Ieșim?”, and staying is one press
  await back();
  await asks('leave');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await page.getByRole('button', { name: 'Mai jucăm' }).tap();
  await expect(page.locator('[data-duo-ask]')).toHaveCount(0);
  await bothReady(page, hands);
  await running(page);
  // in the round: the pause of both; they go on, and it asks again
  for (let i = 0; i < 2; i++) {
    await back();
    await asks('pause');
    await expect(board(page, 'left')).toHaveAttribute('aria-label', /în pauză/);
    if (i === 0) { await page.locator('[data-go]').tap(); await expect(page.locator('[data-duo-ask]')).toHaveCount(0); await page.waitForTimeout(400); }
  }
  // never more than one step more than there was
  expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(steps + 1);
  await back();
  await expect(page).toHaveURL(/\/jocuri\/in-doi\/?$/);
  await expect(page.locator('[data-half]')).toHaveCount(0);
  await context.close();
});

test('an honest press of the ready key always counts: long, sliding, beside a palm, both together', async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL);
  await sitDown(page, 'side', 'turn=20');
  await waits(page);
  await page.waitForTimeout(600);
  const [left, right] = [await spot(page, 'left', '[data-ready]'), await spot(page, 'right', '[data-ready]')];
  const on = (side: Side) => page.locator(`[data-ready="${side}"]`);
  const says = (side: Side, is: boolean) => expect(on(side)).toHaveAttribute('aria-pressed', String(is));
  // a palm rests in the other half, and a finger stays 0.6 s
  await hands.land({ 9: [right[0], 720] });
  await hands.land({ 1: left });
  await page.waitForTimeout(600);
  await hands.raise(1);
  await says('left', true);
  await hands.lift();
  await page.waitForTimeout(1000);
  // a finger that slides 16 px on it
  await hands.land({ 1: left });
  await hands.slide({ 1: [left[0] + 16, left[1]] });
  await hands.lift();
  await says('left', false);
  await page.waitForTimeout(1000);
  // both together, for 0.7 s: they are off
  await hands.land({ 1: left, 2: right });
  await page.waitForTimeout(700);
  await hands.lift();
  await expect(page.locator('[data-duo-pond]')).toHaveCount(0);
  await playing(page);
  await context.close();
});

test('one keyboard: WASD steer the left half, the arrows the right one, Escape is for both', async ({ page }) => {
  await returningVisit(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/joaca/goana/in-doi?turn=30');
  await expect(page.locator('[data-when="side"]')).toBeVisible();
  // (across from each other only where the screen can lie on a table: a tablet's, not a laptop's)
  const flat = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
  await expect(page.locator('[data-when="face"]')).toHaveCount(flat ? 1 : 0);
  await page.locator('[data-when="side"]').click();
  await page.getByRole('button', { name: /^Întrecere/ }).click();
  await waits(page);
  await page.keyboard.press('d');
  await expect(page.locator('[data-ready="left"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-ready="right"]')).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('[data-duo-pond]')).toHaveCount(0);
  await running(page);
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

test('the friend who helps a child who is stuck is not even fetched for a match, by turns or at once; for a level he is (D-274)', async ({ browser, baseURL }) => {
  const { context, page, hands } = await tablet(browser, baseURL);
  const fetched: string[] = [];
  page.on('request', (r) => { if (/\/(Friend|friend|tips\.board)-[^/]*\.js/.test(r.url())) fetched.push(r.url()); });
  await page.goto('/joaca/goana/in-doi?bot=1&turn=2&played=4');
  await page.locator('[data-when="turns"]').tap();
  await page.getByRole('button', { name: /^Întrecere/ }).tap();
  await expect(page.locator('[data-duo-pond]')).toHaveAttribute('data-duo-pond', 'ready', { timeout: 10_000 });
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: /^Începe tura/ }).click();
  await expect(page.locator('[data-duo]')).toHaveAttribute('data-duo', 'done', { timeout: 20_000 });
  await sitDown(page, 'side', 'turn=30');
  await bothReady(page, hands);
  await running(page);
  expect(fetched).toEqual([]);
  await expect(page.locator('[data-friend], [data-lights], [data-shows]')).toHaveCount(0);
  await page.goto('/joaca/goana/nivel/u1-1/');
  await expect.poll(() => fetched.length, { timeout: 20_000 }).toBeGreaterThan(0);
  await context.close();
});
