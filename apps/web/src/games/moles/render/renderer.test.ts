import { describe, expect, it, vi } from 'vitest';
import type { Ghost } from '../../kit/duel';
import type { Bleed } from '../../kit/run';
import { SHARP, botMove } from '../engine/bot';
import { configForEndless, configFromLevel } from '../engine/config';
import { applyBoosts, createGame, letGo, moveCursor, tapAt, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import type { GameState } from '../engine/types';
import { LOOKS, type LookId } from '../looks';
import { readPalette } from './palette';
import { MolesRenderer, PRINT_STEPS } from './renderer';

/** A canvas whose 2D context does nothing but note its calls (jsdom has no 2D canvas). */
function fakeCanvas() {
  const calls: Array<[string, number[]]> = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : (...a: number[]) => { calls.push([String(k), a]); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
  return { canvas, calls };
}
const BLEED: Bleed = { top: 92, right: 0, bottom: 104, left: 0 };
const make = () => { const f = fakeCanvas(); return { r: new MolesRenderer(f.canvas, readPalette(document.body)), ...f }; };
/** The boxes a garden must fit: a phone, a phone on its side, a tablet, a desktop, a big screen, a narrow old phone. */
const BOXES = [[390, 600], [844, 300], [768, 900], [1280, 690], [1920, 980], [320, 480]] as const;
const GRIDS = [[2, 2], [3, 2], [3, 3], [4, 3]] as const;

/** The second canvases a picture is kept on get a 2D context too (it notes the names of its calls in `kept`). */
function keepPictures() {
  const kept: string[] = [];
  const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : () => { kept.push(String(k)); }),
    set: (t, k, v) => { t[k] = v; return true; },
  }) as never);
  return { kept, stop: () => spy.mockRestore() };
}

it('paints the garden once, and anew only for another size, place or theme', () => {
  const pictures = keepPictures();
  const { r } = make();
  const s = createGame(configFromLevel(LEVELS[0]!));
  r.resize(1280, 690, 1, BLEED);
  r.setGrid(3, 2);
  r.draw(s, 1, 16);
  const paints = () => { const n = pictures.kept.filter((k) => k === 'fillRect').length; pictures.kept.length = 0; return n; };
  expect(paints()).toBeGreaterThan(0);
  for (let i = 2; i < 30; i++) r.draw(s, 1, i * 16);
  expect(paints()).toBe(0);
  for (const change of [() => r.resize(900, 690, 1, BLEED), () => r.setPalette(readPalette(document.body), 'sans-serif')]) {
    change();
    r.draw(s, 1, 500);
    expect(paints()).toBeGreaterThan(0);
  }
  pictures.stop();
});

describe('the garden’s picture', () => {
  it('fits every garden in every box, each burrow’s cell at least a finger wide', () => {
    for (const [w, h] of BOXES) {
      for (const [cols, rows] of GRIDS) {
        const { r } = make();
        r.resize(w, h, 2, BLEED);
        r.setGrid(cols, rows);
        const n = cols * rows;
        expect(r.cellW * cols, `${w}x${h} ${cols}x${rows}`).toBeLessThanOrEqual(w + 1e-6);
        expect(r.cellH * rows, `${w}x${h} ${cols}x${rows}`).toBeLessThan(h);
        // the cell is what a tap hits: 64 px or more wherever the screen has them to give
        expect(r.cellW, `${w}x${h} ${cols}x${rows}`).toBeGreaterThanOrEqual(64);
        expect(r.cellH, `${w}x${h} ${cols}x${rows}`).toBeGreaterThanOrEqual(64);
        // a burrow never spills out of its cell, nor out of the box
        expect(r.rx * 2).toBeLessThanOrEqual(r.cellW);
        expect(r.holeX(0) - r.rx).toBeGreaterThanOrEqual(0);
        expect(r.holeX(n - 1) + r.rx).toBeLessThanOrEqual(w + 1e-6);
        expect(r.holeY(0)).toBeGreaterThan(0);
        expect(r.holeY(n - 1) + r.rx * 0.5).toBeLessThan(h);
        // the garden stands in the middle
        expect((r.holeX(0) + r.holeX(n - 1)) / 2).toBeCloseTo(w / 2);
      }
    }
  });

  it('fills a phone from edge to edge', () => {
    const { r } = make();
    r.resize(390, 600, 3, BLEED);
    r.setGrid(3, 3);
    expect(r.cellW).toBeCloseTo(130);
    r.setGrid(4, 3);
    expect(r.cellW).toBeCloseTo(97.5);
  });

  it('finds the burrow under a finger: its whole cell, a little past the garden’s edge, and nothing far away', () => {
    for (const [w, h] of BOXES) {
      for (const [cols, rows] of GRIDS) {
        const { r } = make();
        r.resize(w, h, 1);
        r.setGrid(cols, rows);
        for (let i = 0; i < cols * rows; i++) {
          const x = r.holeX(i);
          const y = r.holeY(i);
          expect(r.holeAt(x, y)).toBe(i);
          // where the mole's head is, and the corners of the cell
          expect(r.holeAt(x, y - r.rx)).toBe(i);
          expect(r.holeAt(x - r.cellW * 0.49, y)).toBe(i);
          expect(r.holeAt(x + r.cellW * 0.49, y)).toBe(i);
        }
        const last = cols * rows - 1;
        expect(r.holeAt(r.holeX(0) - r.cellW * 0.9, r.holeY(0))).toBe(r.cellW * 0.4 <= r.holeX(0) ? 0 : -1);
        expect(r.holeAt(r.holeX(last) + r.cellW * 0.9, r.holeY(last))).toBe(last);
        expect(r.holeAt(r.holeX(0) - r.cellW * 1.2, r.holeY(0))).toBe(-1);
        expect(r.holeAt(r.holeX(last) + r.cellW * 1.2, r.holeY(last))).toBe(-1);
        expect(r.holeAt(r.holeX(0), r.holeY(0) - r.cellH * 1.6)).toBe(-1);
        expect(r.holeAt(r.holeX(last), r.holeY(last) + r.cellH * 1.2)).toBe(-1);
      }
    }
  });

  it('lays the garden out by the box alone, whatever the margin, and paints the soil to the screen’s edges', () => {
    const a = make(); a.r.resize(390, 560, 2);
    const b = make(); b.r.resize(390, 560, 2, BLEED);
    for (const r of [a.r, b.r]) r.setGrid(3, 3);
    expect(b.r.cellW).toBe(a.r.cellW);
    expect(b.r.holeY(4)).toBe(a.r.holeY(4));
    expect(b.r.holeAt(100, 300)).toBe(a.r.holeAt(100, 300));
    expect([b.canvas.width, b.canvas.height]).toEqual([780, (560 + 92 + 104) * 2]);
    b.r.draw(createGame(configFromLevel(LEVELS[0]!)), 1, 16);
    expect(b.calls.find(([k]) => k === 'setTransform')![1]).toEqual([2, 0, 0, 2, 0, 92 * 2]);
    expect(b.calls.some(([k, v]) => k === 'fillRect' && v[0] === 0 && v[1] === -92 && v[2] === 390 && v[3] === 560 + 92 + 104)).toBe(true);
  });

  it('takes the garden’s size from the run it draws', () => {
    const { r } = make();
    r.resize(600, 600, 1);
    r.reset(createGame(configFromLevel(levelById('u1-1')!)));
    expect(r.cellW).toBeLessThanOrEqual(300);
    const two = r.holeX(1) - r.holeX(0);
    r.draw(createGame(configFromLevel(levelById('u3-1')!)), 1, 16);
    expect(r.cellW).toBeCloseTo(150);
    expect(r.holeX(1) - r.holeX(0)).toBeLessThan(two);
  });

  it('writes no words: only the numbers of the points and, with a keyboard, each burrow’s key', () => {
    const { r, calls } = make();
    r.resize(1280, 690, 1);
    const s = createGame(configFromLevel(levelById('u3-8')!));
    const text = () => calls.filter(([k]) => k === 'fillText' || k === 'strokeText').map(([, a]) => String(a[0]));
    let now = 0;
    const steps = (n: number) => {
      for (let i = 0; i < n && s.status === 'playing'; i++) {
        botMove(s);
        const ev = tick(s);
        now += 1000 / 60;
        if (ev.length) r.onEvents(ev, s, now);
        r.draw(s, 0.5, now);
      }
    };
    steps(60 * 12);
    expect(text().length).toBeGreaterThan(0);
    for (const word of text()) expect(word).toMatch(/^\+?\d+$/);
    calls.length = 0;
    r.showKeys(true);
    steps(2);
    expect(new Set(text().filter((w) => /^[A-Z]$/.test(w)))).toEqual(new Set('QWERASDFZXCV'.split('')));
    for (const word of text()) expect(word).toMatch(/^(\+?\d+|[A-Z])$/);
  });

  it('keeps the points’ numbers in the box, under the bar, even from the top row of a phone on its side', () => {
    for (const [w, h] of [[844, 300], [390, 600], [1280, 690]] as const) {
      const { r, calls } = make();
      r.resize(w, h, 1, BLEED);
      const s = createGame(configFromLevel(levelById('u3-1')!));
      r.reset(s);
      // a mole tickled in each burrow of the top row, at the best combo (the biggest numbers)
      let now = 0;
      for (let i = 0; i < 4; i++) r.onEvents([{ type: 'tickle', hole: i, kind: 'gold', points: 500, combo: 5 }], s, now);
      let top = Infinity;
      let y = 0;
      for (let f = 0; f < 60; f++) {
        calls.length = 0;
        now += 1000 / 60;
        r.draw(s, 1, now);
        for (const [k, a] of calls) {
          if (k === 'translate') y = a[1]!;
          if (k === 'strokeText') top = Math.min(top, y);
        }
      }
      // a number's middle never comes nearer the box's top than its own half height
      expect(top, `${w}x${h}`).toBeGreaterThanOrEqual(12);
      expect(top, `${w}x${h}`).toBeLessThan(h / 2);
    }
  });

  it('shows the cursor only when asked, and only while the round is on', () => {
    const count = (s: GameState, on: boolean) => {
      const { r, calls } = make();
      r.resize(800, 600, 1);
      r.showCursor(on);
      r.draw(s, 1, 16);
      return calls.length;
    };
    const s = createGame(configFromLevel(levelById('u2-1')!));
    moveCursor(s, 1, 1);
    expect(count(s, true)).toBeGreaterThan(count(s, false));
    s.status = 'won';
    expect(count(s, true)).toBe(count(s, false));
  });

  // (one test a run: the eight of them in one ran out of its time on a busy machine)
  const RUNS: Array<[LookId, () => GameState, number, number]> = [
    ['plain', () => createGame(configFromLevel(levelById('u3-8')!)), 1280, 690],
    ['hat', () => createGame(configFromLevel(levelById('u2-8')!)), 390, 600],
    ['crown', () => { const s = createGame(configForEndless('turbo', 4)); applyBoosts(s, ['slow', 'double', 'chance', 'shield']); return s; }, 844, 300],
    ['shades', () => createGame(configFromLevel(levelById('u1-8')!)), 1920, 980],
  ];
  it('has a run to draw for every look', () => {
    expect(RUNS.map(([look]) => look)).toEqual(LOOKS.map((l) => l.id));
  });
  describe.each([['with motion', false], ['without motion', true]] as const)('%s', (_, still) => {
    it.each(RUNS)('draws a whole run in the look %s: every kind of mole, the friends and the gifts', (look, start, w, h) => {
      const { r, calls } = make();
      r.reducedMotion = still;
      r.setLook(look);
      r.showKeys(look !== 'hat');
      r.showCursor(look === 'crown');
      r.resize(w, h, 1, BLEED);
      const s = start();
      r.reset(s);
      let now = 0;
      for (let i = 0; i < 60 * 45 && s.status === 'playing'; i++) {
        // a player who is good but not perfect: a carrot goes now and then, a friend is tapped, an empty burrow too
        if (i % 400 < 330) botMove(s, SHARP);
        if (i % 610 === 0) { const f = s.holes.findIndex((x) => x.kind === 'friend' && x.phase === 'up'); tapAt(s, f >= 0 ? f : 0); }
        const ev = tick(s);
        now += 1000 / 60;
        if (ev.length) r.onEvents(ev, s, now);
        if (i % 9 === 0) r.draw(s, 0.5, now);
      }
      r.draw(s, 1, now + 16);
      r.draw(s, 1, now + 600);
      expect(calls.length).toBeGreaterThan(3000);
      expect(calls.some(([k]) => k === 'clip')).toBe(true);
      expect(calls.some(([k]) => k === 'ellipse')).toBe(true);
      // every save has its restore, so no clip or shift outlives its burrow
      expect(calls.filter(([k]) => k === 'save').length).toBe(calls.filter(([k]) => k === 'restore').length);
    });
  });

  it('draws the end of a round both ways, and starts the next one clean', () => {
    for (const taps of [true, false]) {
      const { r, calls } = make();
      r.resize(1024, 700, 1);
      const s = createGame(configFromLevel(levelById('u1-1')!));
      r.reset(s);
      let now = 0;
      while (s.status === 'playing') {
        if (taps) botMove(s);
        const ev = tick(s);
        now += 1000 / 60;
        if (ev.length) r.onEvents(ev, s, now);
        if (s.step % 9 === 0) r.draw(s, 0.5, now);
      }
      expect(s.status).toBe(taps ? 'won' : 'lost');
      r.draw(s, 1, now + 100);
      r.setPalette(readPalette(document.body), 'sans-serif');
      r.reset(createGame(configFromLevel(levelById('u1-2')!)));
      calls.length = 0;
      r.draw(createGame(configFromLevel(levelById('u1-2')!)), 1, now + 200);
      expect(calls.some(([k]) => k === 'fillText')).toBe(false);
    }
  });
});

/** The other child's play, noting what is drawn of it and with what. */
const shade = (calls: (readonly [string, unknown[]])[], now: number[]): Ghost => {
  const note = (what: string) => (...with_: unknown[]) => { (calls as [string, unknown[]][]).push([what, with_.slice(1)]); };
  return { now, was: now, share: 1, at: (i) => now[i]!, shape: note('ghost shape'), band: note('ghost band'), mark: note('ghost mark'), figure: note('ghost figure') };
};

describe('the print of the other child’s tickle, where two play at once', () => {
  it('lies on the earth before every mound, fades, and is gone; the rest of the picture stays as it is', () => {
    const { r, calls } = make();
    r.resize(512, 600, 1);
    r.reducedMotion = true;
    const s = createGame(configForEndless('calm', 3));
    for (let i = 0; i < 200; i++) tick(s);
    const drawn = (g: Ghost | null) => { calls.length = 0; r.draw(s, 1, 5000, g); return calls.map(([k, v]) => `${k} ${(v as unknown[]).map((n) => (typeof n === 'number' ? n.toFixed(2) : '')).join()}`); };
    drawn(null);
    const alone = drawn(null);
    const now = [PRINT_STEPS, 6, PRINT_STEPS, PRINT_STEPS, 40, PRINT_STEPS];
    const two = drawn(shade(calls, now));
    const at = two.findIndex((c) => c.startsWith('ghost'));
    const last = two.findLastIndex((c) => c.startsWith('ghost'));
    expect(two.slice(at, last + 1).filter((c) => c.startsWith('ghost band'))).toHaveLength(2);
    // (two calls make each ring's path)
    const before = alone.length - (two.length - last - 1);
    expect(before).toBeLessThanOrEqual(at);
    expect([...two.slice(0, before), ...two.slice(last + 1)]).toEqual(alone);
    const share = (n: number) => { now.fill(PRINT_STEPS); now[0] = n; drawn(shade(calls, now)); return calls.find(([k]) => (k as string) === 'ghost band')?.[1][1] as number | undefined; };
    expect(share(0)).toBe(1);
    expect(share(PRINT_STEPS - 8)).toBeLessThan(0.4);
    expect(share(PRINT_STEPS)).toBeUndefined();
  });
});

describe('the barrow of laughter (D-284)', () => {
  /** Every garden in every box: the usual ones, small phones, and the narrow and the low halves where two play at once. */
  const all = (check: (r: MolesRenderer, name: string, w: number, n: number) => void) => {
    const more = [[360, 500], [320, 440], [320, 380], [384, 900], [512, 640], [590, 690], [640, 670], [400, 1150], [800, 560], [1280, 330], [667, 260]] as const;
    for (const [cols, rows] of GRIDS) for (const [w, h] of [...BOXES, ...more]) for (const carrots of [4, 5, 7]) {
      const { r } = make();
      r.resize(w, h, 1, BLEED);
      r.setGrid(cols, rows, true, carrots);
      check(r, `${cols}x${rows} in ${w}x${h}, ${carrots} carrots`, w, cols * rows);
    }
  };
  it('has a place of its own, a finger wide at least, that holds all of it and who waits in it', () => {
    all((r, name, w) => {
      const { x, y, u } = r.barrowBox;
      expect(u, name).toBeGreaterThan(15);
      // its wheel, its handle's end, the ground, and the heads of the two who bounce in it
      for (const [px, py] of [[x - u, y - 1], [x + u * 1.3, y - u], [x - u * 0.9, y - u * 2.15], [x + u * 0.9, y - u * 2.15], [x, y - 22], [x - 22, y - 22], [x + 22, y - 22]] as const) {
        expect(r.onBarrow(px, py), `${name} at ${px - x}, ${py - y} of ${u}`).toBe(true);
        expect(r.holeAt(px, py), name).toBe(-1);
      }
      expect(x + u * 1.3, name).toBeLessThanOrEqual(w + 2);
    });
  });
  it('takes no tap meant for a burrow: all of every mound, and of the mole in it, is the burrow’s', () => {
    all((r, name, _w, n) => {
      const rx = r.burrowRx;
      for (let i = 0; i < n; i++) for (const [dx, dy] of [[0, 0], [-0.98, 0.06], [0.98, 0.06], [0, 0.5], [-0.6, 0.4], [0.6, 0.4], [-0.7, -0.2], [0.7, -0.2], [0, -1.4]] as const) {
        const x = r.holeX(i) + dx * rx; const y = r.holeY(i) + dy * rx;
        expect(r.onBarrow(x, y), `${name}, burrow ${i} at ${dx}, ${dy}`).toBe(false);
        expect(r.holeAt(x, y), `${name}, burrow ${i} at ${dx}, ${dy}`).toBe(i);
      }
    });
  });
  it('leaves the burrows their fingers’ room beside it', () => {
    all((r, name, w, n) => { const cols = n === 4 ? 2 : n === 12 ? 4 : 3; expect(r.holeX(1) - r.holeX(0), name).toBeGreaterThanOrEqual(Math.min(100, w / cols - 1)); });
  });

  it('is not there in a garden before it, nor is a tap on its place', () => {
    const { r } = make();
    r.resize(390, 600, 1, BLEED);
    r.setGrid(3, 3, false, 5);
    expect(r.onBarrow(r.barrowAt.x, r.barrowAt.y)).toBe(false);
  });

  it('shows the hand by a ball that waits, for a finger, until it is told not to', () => {
    const { r, calls } = make();
    (globalThis as { Path2D?: unknown }).Path2D ??= class {};
    r.resize(390, 600, 1, BLEED);
    const s = createGame(configFromLevel(levelById('u2-3')!));
    r.reset(s);
    r.showHand(true);
    const size = () => { calls.length = 0; r.draw(s, 1, 9000); return calls.filter(([k]) => k === 'scale').length; };
    for (const i of [0, 4]) Object.assign(s.holes[i]!, { kind: 'mole', phase: 'up', t: 20, len: 1e6, hp: 1 });
    const alone = (g: typeof s): number => { r.showHand(false); calls.length = 0; r.draw(g, 1, 9000); r.showHand(true); return calls.filter(([k]) => k === 'scale').length; };
    const none = size();
    s.balls = 1;
    const both = size();
    r.showHand(false);
    const ball = size();
    expect(both).toBeGreaterThan(ball);
    expect(ball).toBeGreaterThanOrEqual(none);
    // (nor while hardly anyone is out to laugh)
    r.showHand(true);
    expect(size()).toBe(both);
    s.holes[0]!.kind = null;
    expect(size()).toBe(alone(s));
    s.holes[0]!.kind = 'mole';
    r.showBallKey('B');
    expect(size()).toBe(ball);
  });

  it('draws the chain, the ball, one let go and two, with and without motion, and puts every brush back', () => {
    for (const still of [false, true]) {
      const { r, calls } = make();
      r.reducedMotion = still;
      r.resize(390, 600, 1, BLEED);
      const s = createGame(configFromLevel(levelById('u2-4')!));
      r.reset(s);
      let now = 0;
      const go = (n: number) => { calls.length = 0; for (let i = 0; i < n; i++) { const ev = tick(s); now += 1000 / 60; if (ev.length) r.onEvents(ev, s, now); r.draw(s, 0.5, now); } return calls.length; };
      const rest = go(1);
      s.balls = 1;
      const held = go(1);
      expect(held).toBeGreaterThan(rest);
      for (const balls of [1, 2]) { s.balls = balls; letGo(s); go(20); expect(calls.filter(([k]) => k === 'save').length).toBe(calls.filter(([k]) => k === 'restore').length); go(240); }
      expect(calls.flatMap(([, a]) => a).every((n) => typeof n !== 'number' || Number.isFinite(n))).toBe(true);
    }
  });

  it('writes its key on the barrow only while a ball waits there', () => {
    const { r, calls } = make();
    r.resize(390, 600, 1, BLEED);
    const s = createGame(configFromLevel(levelById('u2-4')!));
    r.reset(s);
    r.showBallKey('B');
    const words = () => { calls.length = 0; r.draw(s, 1, 9000); return calls.filter(([k]) => k === 'fillText').map(([, a]) => String(a[0])); };
    expect(words()).not.toContain('B');
    s.balls = 1;
    expect(words()).toContain('B');
    r.showBallKey('');
    expect(words()).not.toContain('B');
  });

  it('shows the other child’s ball as a faint shape while it rolls, and only then', () => {
    const { r, calls } = make();
    r.resize(512, 600, 1);
    const s = createGame(configForEndless('calm', 3));
    r.reset(s);
    const now = [...Array(s.holes.length).fill(PRINT_STEPS), 0, 0];
    const figures = () => { calls.length = 0; r.draw(s, 1, 9000, shade(calls, now)); return calls.filter(([k]) => k === 'ghost figure').length; };
    expect(figures()).toBe(0);
    now[s.holes.length] = 20;
    expect(figures()).toBe(1);
  });
});
