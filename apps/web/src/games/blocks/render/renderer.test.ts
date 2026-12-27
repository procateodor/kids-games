import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGame, place } from '../engine/game';
import { configFromLevel, readPlot } from '../engine/config';
import { levelById } from '../engine/levels';
import { N } from '../engine/plot';
import { shapeById } from '../engine/shapes';
import { FREE, SUN, type GameState } from '../engine/types';
import { layoutFor } from './layout';
import { readPalette } from './palette';
import { BlocksRenderer, newView } from './renderer';

/** A canvas whose 2D context does nothing (jsdom has none): enough to size the board and read its layout. */
function fakeCanvas(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  const ctx = new Proxy({}, { get: () => () => undefined, set: () => true });
  cv.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
  return cv;
}

describe('the garden drawn full screen (D-177)', () => {
  it.each([[390, 640], [668, 330], [1104, 680], [2560, 1320]] as const)('a box of %d × %d is laid out as it was; only the canvas grows to the screen', (w, h) => {
    const r = new BlocksRenderer(fakeCanvas(), readPalette(document.body));
    r.resize(w, h, 1, { top: 120, right: 30, bottom: 84, left: 30 });
    // the plot, the tray and every place a touch is read by: the box's alone
    expect(r.layout).toEqual(layoutFor(w, h));
    const cv = (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect([cv.width, cv.height]).toEqual([w + 60, h + 204]);
  });

  it('caps the whole screen at about four million pixels, not the box alone', () => {
    const r = new BlocksRenderer(fakeCanvas(), readPalette(document.body));
    r.resize(2400, 1300, 2, { top: 120, right: 80, bottom: 20, left: 80 });
    const cv = (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect(cv.width * cv.height).toBeLessThanOrEqual(4_210_000);
  });
});

/** A 2D context that writes down every call it is given, with its arguments. */
function recorder(log: Array<[string, unknown[]]>): CanvasRenderingContext2D {
  return new Proxy({}, { get: (_, name) => (...args: unknown[]) => { log.push([String(name), args]); }, set: () => true }) as unknown as CanvasRenderingContext2D;
}

describe('the garden is dug into the lawn, not laid on it as cards (D-178)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it.each([[390, 640], [1104, 680]] as const)('a box of %d × %d: no slab under the plot and no card under a place of the tray; the places are where they were', (w, h) => {
    const log: Array<[string, unknown[]]> = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => recorder(log)) as never);
    // (a canvas of its own, whose context is the recorder too: the frame is drawn on it, the plot's sheet on another)
    const r = new BlocksRenderer(document.createElement('canvas'), readPalette(document.body));
    r.resize(w, h, 1, { top: 120, right: 30, bottom: 84, left: 30 });
    r.draw(createGame(configFromLevel(levelById('u1-1')!)), newView(), 1000);
    const l = r.layout;
    // nothing as large as the plot or as a place of the tray is a rounded rectangle (the slab and the cards were)
    const big = log.filter(([n, a]) => n === 'roundRect' && ((a[2] as number) >= l.cell * 2 || (a[3] as number) >= l.cell * 2));
    expect(big).toEqual([]);
    // each place is a worn round of the lawn, filling its box: the box a touch takes hold of, as before
    for (const b of l.slots) expect(log).toContainEqual(['ellipse', [b.x + b.w / 2, b.y + b.h / 2, b.w / 2, b.h / 2, 0, 0, Math.PI * 2]]);
    expect(l).toEqual(layoutFor(w, h));
  });
});

describe('a garden nobody plays in', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  /** How many things a frame at `now` draws. */
  const garden = (still: boolean, full = false) => {
    const log: Array<[string, unknown[]]> = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => recorder(log)) as never);
    const r = new BlocksRenderer(document.createElement('canvas'), readPalette(document.body));
    r.reducedMotion = still;
    r.resize(390, 640, 1, full ? { top: 120, right: 0, bottom: 84, left: 0 } : undefined);
    const s = createGame(configFromLevel(levelById('u1-1')!));
    const v = newView();
    const drawn = (now: number) => { const before = log.length; r.draw(s, v, now); return log.length - before; };
    drawn(1000);
    drawn(2000);
    return { r, s, drawn };
  };

  it('is drawn again only while a patch hops or the first planting is shown, and goes back to rest', () => {
    const { r, drawn } = garden(false);
    const rest = drawn(3000);
    expect(rest).toBe(0);
    r.hopPatch(0, 4000);
    expect(drawn(4100)).toBeGreaterThan(0);
    drawn(5000);
    expect(drawn(5100)).toBe(0);
    r.showMove(0, 2, 2, 6000);
    expect(drawn(7000)).toBeGreaterThan(0);
    drawn(9000);
    expect(drawn(9100)).toBe(0);
  });

  it('what grows there wobbles when it is touched, and Ilinca hops; the bare earth has nothing to say', () => {
    for (const still of [false, true]) {
      const { r, s, drawn } = garden(still);
      drawn(3000);
      const { slab, plotX, plotY, cell } = r.layout;
      const on = (x: number, y: number) => r.pet(s, plotX + (x + 0.5) * cell, plotY + (y + 0.5) * cell, 4000);
      s.cells.fill(FREE);
      expect(on(2, 3)).toBe(false);
      s.cells[3 * N + 2] = 1;
      expect(on(2, 3)).toBe(true);
      expect(drawn(4100) > 0).toBe(!still);
      drawn(5000);
      expect(drawn(5100)).toBe(0);
      expect(r.pet(s, slab.x - 9999, 0, 6000)).toBe(false);
    }
  });

  it('with reduced motion no patch hops', () => {
    const { r, drawn } = garden(true);
    r.hopPatch(0, 4000);
    expect(drawn(4100)).toBe(0);
  });

  it('full screen, with Ilinca by it: she blinks and a butterfly comes by, between them nothing is drawn; with reduced motion nothing ever moves', () => {
    const count = (still: boolean) => { const { drawn } = garden(still, true); let n = 0; for (let t = 3000; t < 45_000; t += 50) if (drawn(t) > 0) n++; return n; };
    // (a visit of about 8 seconds in 21, and a blink every three and a half)
    expect(count(false)).toBeGreaterThan(100);
    expect(count(false)).toBeLessThan(520);
    expect(count(true)).toBe(0);
  });
});

describe('a sunflower turns in the picture (D-283)', () => {
  const E = '........';
  const run = (goal: { kind: 'beds'; count: number } | null = null, still = false, inset?: { top: number; right: number; bottom: number; left: number }) => {
    const s = createGame({ ...configFromLevel(levelById('u1-4')!), goal, plot: readPlot([E, E, '....s...', E, E, E, E, '333.s333']) });
    s.tray = [{ shape: shapeById('dot').index, id: 1 }, null, null];
    const r = new BlocksRenderer(fakeCanvas(), readPalette(document.body));
    r.resize(390, 640, 1, inset);
    r.reducedMotion = still;
    r.draw(s, newView(), 1000);
    r.onEvents(place(s, 0, 3, 7), 1000);
    return { s, r: r as unknown as { opens: Float64Array; lands: Float64Array; turning: { on: boolean; x: number; y: number; at: number }[]; bloomed: number; wonAt: number; draw: BlocksRenderer['draw'] } };
  };

  it('its own bed opens first; then a seed falls on each free place, the farther the later, and the place opens after it', () => {
    const { r } = run();
    const at = (x: number, y: number) => y * N + x;
    for (let y = 6; y > 2; y--) {
      expect(r.lands[at(4, y)]!).toBeGreaterThan(r.opens[at(0, 7)]!);
      expect(r.opens[at(4, y)]!).toBeGreaterThan(r.lands[at(4, y)]!);
      expect(r.lands[at(4, y)]!).toBeGreaterThan(r.lands[at(4, y + 1)] ?? 0);
    }
    // the next one turns only when the seeds have reached it, and stands until it has sown
    const [first, second] = r.turning.filter((t) => t.on);
    expect([first!.x, first!.y, second!.x, second!.y]).toEqual([4, 7, 4, 2]);
    expect(second!.at).toBeGreaterThan(first!.at + 400);
    expect(r.opens[at(4, 2)]!).toBeGreaterThan(r.opens[at(0, 2)]! - 400);
  });

  it('the feast of a win waits until the last seeds have come up; a frame in the middle of it draws', () => {
    const { s, r } = run({ kind: 'beds', count: 3 });
    expect(s.status).toBe('won');
    expect(r.wonAt).toBe(r.bloomed);
    expect(r.wonAt).toBeGreaterThan(1000 + 1000);
    expect(s.cells.includes(SUN)).toBe(false);
    for (let t = 1000; t < 6000; t += 90) expect(() => r.draw(s, newView(), t)).not.toThrow();
  });

  it('one that helps by itself first turns and sows: what it won is shown as its seeds bloom, not before', () => {
    const { r } = run();
    const at = 9000;
    (r as unknown as BlocksRenderer).onEvents([
      { type: 'rescue', kind: 'sun', x: 4, y: 2 },
      { type: 'pick', rows: 1 << 2, cols: 1 << 4, beds: 2, chain: 1, points: 300, waves: [0, (1 << 2) | (1 << (N + 4))], cells: [{ x: 4, y: 2, cell: SUN }, { x: 0, y: 2, cell: FREE }] },
    ] as unknown as Parameters<BlocksRenderer['onEvents']>[0], at);
    const won = (r as unknown as { popups: { on: boolean; text: string; born: number }[] }).popups.find((q) => q.on && q.text === '+300' && q.born >= at)!;
    expect(r.turning.some((q) => q.on && q.x === 4 && q.y === 2 && q.at > at)).toBe(true);
    // (as the first of the beds it sows opens, a second and a half after the patch was let go, not when the last has)
    expect(won.born).toBeGreaterThan(at + 600);
    expect(won.born).toBeLessThan(Math.max(at + 1700, r.bloomed - 300));
  });

  it('with motion off the beds, the plants and the sunflower all stand to be seen for a moment, then go together, and the plot rests', () => {
    const { s, r } = run(null, true);
    const at = (t: number) => { const seen = vi.spyOn(r as unknown as { sownStill: (s: GameState, now: number) => void }, 'sownStill'); r.draw(s, newView(), t); const n = seen.mock.calls.length; seen.mockRestore(); return n; };
    const cells = (r as unknown as { sownCells: Int8Array }).sownCells;
    expect(cells[7 * N + 4]).toBe(SUN);
    expect(cells[7 * N]).toBe(3);
    expect(cells[4 * N + 4]).toBe(FREE);
    expect(cells[0]).toBe(-1);
    expect(at(1100)).toBe(1);
    expect(at(1900)).toBe(1);
    expect(at(2200)).toBe(0);
  });

  it('the points keep off the face of the sunflower that grows, and golden flowers fly to the basket with the others', () => {
    const s = createGame({ ...configFromLevel(levelById('u1-4')!), goal: null, plot: readPlot([E, E, E, E, E, E, '333..444', '111..222']) });
    s.tray = [{ shape: shapeById('square-2').index, id: 1 }, null, null];
    const r = new BlocksRenderer(fakeCanvas(), readPalette(document.body));
    r.resize(390, 640, 1);
    r.draw(s, newView(), 1000);
    r.onEvents(place(s, 0, 3, 6), 1000);
    const i = s.cells.indexOf(SUN);
    const p = (r as unknown as { popups: { on: boolean; x: number; y: number }[] }).popups.find((q) => q.on)!;
    expect(Math.hypot(p.x - (i % N) - 0.5, p.y - ((i / N) | 0) - 0.5)).toBeGreaterThan(1.2);
    // nor on the one that sows, or on the column it sows
    const { r: gold } = run();
    const q = (gold as unknown as { popups: { on: boolean; x: number }[] }).popups.find((k) => k.on)!;
    expect(Math.abs(q.x - 4.5)).toBeGreaterThan(1.5);
    // (the basket stands beside the plot full screen)
    const { r: sown } = run(null, false, { top: 120, right: 0, bottom: 84, left: 0 });
    const flies = (sown as unknown as { flies: { on: boolean; kind: number }[] }).flies.filter((f) => f.on);
    expect(flies.some((f) => f.kind === FREE)).toBe(true);
    expect(flies.some((f) => f.kind === 3)).toBe(true);
  });
});
