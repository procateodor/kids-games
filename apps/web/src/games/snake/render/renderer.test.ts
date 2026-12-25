import { afterEach, describe, expect, it, vi } from 'vitest';
import { configFromLevel, configForEndless } from '../engine/config';
import { createGame, queueTurn, tick } from '../engine/game';
import { levelById } from '../engine/levels';
import { readPalette } from './palette';
import { SnakeRenderer, fieldCell, fieldTurns, leads } from './renderer';
import { fitsBetterTransposed } from '../engine/config';
import { KEY_SIDE, keyRoom } from '../../kit/overKeys';

/** A canvas whose 2D context does nothing (jsdom has none): enough to size the board and read its layout. */
function fakeCanvas(): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  const ctx = new Proxy({}, { get: () => () => undefined, set: () => true });
  cv.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
  return cv;
}

describe('the board drawn full screen (D-177)', () => {
  it.each([[390, 640], [668, 330], [1104, 680], [2560, 1320]] as const)('a box of %d × %d is laid out as it was; only the canvas grows to the screen', (w, h) => {
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    const bleed = { top: 120, right: 30, bottom: 84, left: 30 };
    const plain = new SnakeRenderer(fakeCanvas(), readPalette(document.body));
    plain.setConfig(cfg);
    plain.resize(w, h, 1);
    const full = new SnakeRenderer(fakeCanvas(), readPalette(document.body));
    full.setConfig(cfg);
    full.resize(w, h, 1, bleed);
    expect([full.cell, full.ox, full.oy]).toEqual([plain.cell, plain.ox, plain.oy]);
    // (the fake canvas keeps the sizes it is given)
    const store = (r: SnakeRenderer) => (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect([store(plain).width, store(plain).height]).toEqual([w, h]);
    expect([store(full).width, store(full).height]).toEqual([w + 60, h + 204]);
  });

  it('caps the whole screen at about four million pixels, not the box alone', () => {
    const r = new SnakeRenderer(fakeCanvas(), readPalette(document.body));
    r.resize(2400, 1300, 2, { top: 120, right: 80, bottom: 20, left: 80 });
    const cv = (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect(cv.width * cv.height).toBeLessThanOrEqual(4_210_000);
    expect(cv.width / cv.height).toBeCloseTo(2560 / 1440, 2);
  });
});

/** A 2D context that writes down every call it is given, with its arguments. */
function recorder(log: Array<[string, unknown[]]>): CanvasRenderingContext2D {
  return new Proxy({}, { get: (_, name) => (...args: unknown[]) => { log.push([String(name), args]); }, set: () => true }) as unknown as CanvasRenderingContext2D;
}

describe('a crash (crumple.ts)', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  /** A snake driven straight into the hedge: how far each piece is drawn from its cell at some moments after it, in cells. */
  const bumped = (still: boolean, moments: readonly number[]) => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => recorder([])) as never);
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    const r = new SnakeRenderer(fakeCanvas(), readPalette(document.body));
    r.reducedMotion = still;
    r.setConfig(cfg);
    r.resize(390, 640, 1);
    const s = createGame(cfg);
    let prev = s.snake.slice();
    let now = 1000;
    // (up from where it begins, so the whole of it lies in a line when it meets the hedge)
    queueTurn(s, 0);
    for (let i = 0; i < 60 && s.status === 'playing'; i++) { prev = s.snake.slice(); r.onEvents(tick(s), s, (now += 100)); r.draw(s, prev, 1, now); }
    expect([s.status, s.cause]).toEqual(['lost', 'wall']);
    const at = r as unknown as { px: number[]; py: number[]; cx(c: number): number; cy(c: number): number };
    return moments.map((ms) => { r.draw(s, prev, 1, now + ms); return s.snake.map((c, i) => Math.hypot(at.px[i]! - at.cx(c), at.py[i]! - at.cy(c)) / r.cell); });
  };

  it('runs down the body from the head, which is thrown back, and the snake lies straight again before the panel comes', () => {
    const moments = Array.from({ length: 23 }, (_, k) => k * 50);
    const frames = bumped(false, moments);
    const most = frames[0]!.map((_, i) => Math.max(...frames.map((f) => f[i]!)));
    expect(most[0]!).toBeGreaterThan(0.25);
    for (const m of most.slice(1)) expect(m).toBeGreaterThan(0.15);
    const when = (i: number) => frames.findIndex((f) => f[i]! > 0.1);
    expect(when(most.length - 1)).toBeGreaterThanOrEqual(when(1));
    for (const m of frames[22]!.slice(1)) expect(m).toBeLessThan(0.05);
  });

  it('is not drawn with reduced motion', () => {
    for (const f of bumped(true, [50, 200, 400])) for (const m of f) expect(m).toBeLessThan(1e-4);
  });
});

describe('the field is part of the meadow, not a card on it (D-178)', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  /** What the picture's still layer is drawn with, for `cfg` in a 390 × 640 box with a full-screen bleed. */
  function layerCalls(cfg: ReturnType<typeof configFromLevel>) {
    const log: Array<[string, unknown[]]> = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation((() => recorder(log)) as never);
    const r = new SnakeRenderer(fakeCanvas(), readPalette(document.body));
    r.setConfig(cfg);
    r.resize(390, 640, 1, { top: 120, right: 0, bottom: 84, left: 0 });
    // (with nothing on the field: the things to eat are stickers drawn on canvases of their own, with strokes of their
    // own that round their corners, D-179, and every canvas writes to this one log)
    const st = createGame(cfg);
    st.items.length = 0;
    r.draw(st, [], 1, 1000);
    return { r, log, W: cfg.w * r.cell, H: cfg.h * r.cell };
  }

  it('draws the lawn square to the cells, with no rounded slab, drop or outline round it', () => {
    const { r, log, W, H } = layerCalls(configFromLevel(levelById('u1-1')!, 1));
    // no rounded rectangle at the field's corner (the card and its drop were), and no line drawn round it
    expect(log.filter(([n, a]) => n === 'roundRect' && a[0] === r.ox)).toEqual([]);
    expect(log.some(([n]) => n === 'stroke')).toBe(false);
    // the lawn is the field's own rectangle
    expect(log).toContainEqual(['rect', [r.ox, r.oy, W, H]]);
  });

  it('a walled edge has a hedge round it; an edge the snake goes through has stepping marks and no hedge', () => {
    const walled = layerCalls(configFromLevel(levelById('u1-1')!, 1));
    expect(walled.log.some(([n, a]) => n === 'clip' && a[0] === 'evenodd')).toBe(true);
    vi.restoreAllMocks();
    const wraps = layerCalls(configForEndless('calm', 1));
    expect(wraps.log.some(([n, a]) => n === 'clip' && a[0] === 'evenodd')).toBe(false);
  });
});

describe('the field turned on its side for the box it is played in (D-153, D-195)', () => {
  const FIELDS = [[14, 10], [16, 12], [20, 14], [24, 16]] as const;
  /** The box the board has on a touch screen whose stage under the bar is `w` × `h`: what the kit says the four keys leave. */
  const played = (vw: number, w: number, h: number, sideways: boolean) => {
    const { split } = keyRoom(w, h, { keys: [2, 2], side: vw >= 768 ? KEY_SIDE.tablet : KEY_SIDE.phone, sideways });
    return [split.w, split.h] as const;
  };
  /** A cell's side with the field laid the way the rule says. */
  const cell = (c: number, r: number, box: readonly [number, number], turned: boolean) => (turned ? fieldCell(r, c, box[0], box[1]) : fieldCell(c, r, box[0], box[1]));

  it('the renderer lays the field out with the same measure', () => {
    expect(fieldCell(14, 10, 390, 640)).toBe(27);
    expect(fieldCell(10, 14, 390, 590.5)).toBeCloseTo(37.8, 6);
    const r = new SnakeRenderer(fakeCanvas(), readPalette(document.body));
    r.setConfig(configFromLevel(levelById('u2-1')!, 1));
    r.resize(820, 968, 1);
    expect(r.cell).toBe(fieldCell(20, 14, 820, 968));
    expect([r.ox, r.oy]).toEqual([(820 - r.cell * 20) / 2, (968 - r.cell * 14) / 2]);
  });

  // the stage under the bar as measured in a browser at each screen size (a level's bar is taller on a phone held upright)
  it.each([
    ['360×640, a level', 360, 360, 470.5, false, [false, false, false, false]],
    ['360×640, endless', 360, 360, 520, false, [true, true, true, true]],
    ['390×844, a level', 390, 390, 674.5, false, [true, true, true, true]],
    ['390×844, endless', 390, 390, 724, false, [true, true, true, true]],
    ['844×390', 844, 844, 330, true, [false, false, false, false]],
    ['768×1024', 768, 768, 904, false, [false, false, false, false]],
    ['820×1180', 820, 820, 1060, false, [true, true, true, true]],
    ['1180×820', 1180, 1180, 700, true, [false, false, false, false]],
  ] as const)('%s: each field is turned where its cells gain a tenth in the box the keys really leave', (_, vw, w, h, sideways, turned) => {
    const box = played(vw, w, h, sideways);
    expect(FIELDS.map(([c, r]) => fieldTurns(c, r, box))).toEqual(turned);
    for (const [c, r] of FIELDS) {
      const t = fieldTurns(c, r, box);
      // turned: a tenth larger at the least; as drawn: turning would gain less than a tenth (the field's 6 px of room aside)
      if (t) expect(cell(c, r, box, true)).toBeGreaterThan(cell(c, r, box, false) * 1.1);
      else expect(cell(c, r, box, true)).toBeLessThan(cell(c, r, box, false) * 1.11);
    }
  });

  it('a tablet of 820 × 1180 held upright: the keys take one row of 92 px, not two, so every field stands upright and its cells grow', () => {
    const box = played(820, 820, 1060, false);
    expect(box).toEqual([820, 968]);
    // (what the game took the keys to need before: 168 px under the board; no field was turned then)
    expect(FIELDS.map(([c, r]) => fitsBetterTransposed(c, r, 820, 1060 - 168))).toEqual([false, false, false, false]);
    expect(FIELDS.map(([c, r]) => +cell(c, r, box, false).toFixed(2))).toEqual([57.71, 50.5, 40.4, 33.67]);
    expect(FIELDS.map(([c, r]) => +cell(c, r, box, fieldTurns(c, r, box)).toFixed(2))).toEqual([68.29, 59.75, 47.8, 39.83]);
  });

  it('a screen held sideways and nearly square: a field the older measure turned stays turned while that shows it larger', () => {
    // a stage of 660 × 530 on a phone-sized touch screen held sideways: the keys leave 500 × 530 (they were taken to leave 428)
    const box = played(660, 660, 530, true);
    expect(box).toEqual([500, 530]);
    expect(fieldTurns(14, 10, box)).toBe(false);
    expect(fieldTurns(14, 10, box, [660 - 232, 530])).toBe(true);
    expect(fieldCell(10, 14, 500, 530)).toBeGreaterThan(fieldCell(14, 10, 500, 530));
    // … and no longer where the field shows larger as it was drawn
    const wide = played(700, 700, 530, true);
    expect(fitsBetterTransposed(14, 10, 700 - 232, 530)).toBe(true);
    expect(fieldTurns(14, 10, wide, [700 - 232, 530])).toBe(false);
    expect(fieldCell(14, 10, wide[0], wide[1])).toBeGreaterThan(fieldCell(10, 14, wide[0], wide[1]));
  });

  it('on no touch screen is a cell smaller than with the older measure of the keys (168 px under the board, 232 beside it)', () => {
    let grew = 0;
    for (let w = 280; w <= 1400; w += 4) {
      for (let h = 200; h <= 1300; h += 4) {
        for (const sideways of [true, false]) {
          // (the bar over the stage is 60 to 170 px tall, so a stage this much wider than tall is on a screen held sideways)
          if (sideways ? w <= h + 60 : w > h + 170) continue;
          const box = played(w, w, h, sideways);
          if (box[0] < 150 || box[1] < 150) continue;
          // the older box; upright it was measured with or without the bar's second line (49.5 px)
          const olds = sideways ? [[w - 232, h] as const] : [[w, h - 168] as const, [w, h - 168 + 49.5] as const];
          for (const [c, r] of FIELDS) {
            const now = cell(c, r, box, fieldTurns(c, r, box, sideways ? [w - 232, h] : undefined));
            for (const old of olds) {
              const before = cell(c, r, box, fitsBetterTransposed(c, r, old[0], old[1]));
              if (now < before) throw new Error(`${c}×${r} in a stage of ${w}×${h}${sideways ? ' sideways' : ''}: ${now} < ${before}`);
              if (now > before) grew++;
            }
          }
        }
      }
    }
    expect(grew).toBeGreaterThan(0);
  });
});

describe('the body beside a portal points into it', () => {
  // a field of 10 columns: doors at (2, 1) and (7, 5)
  const w = 10;
  const at = (x: number, y: number) => y * w + x;
  const portal = new Int16Array(80).fill(-1);
  portal[at(2, 1)] = at(7, 5); portal[at(7, 5)] = at(2, 1);
  const cfg = { w, portal };

  it('whichever way the snake turned after it came out', () => {
    // it went left through the door at (2, 1): the piece still at (3, 1) lies left of its door
    expect(leads(cfg, at(3, 1), at(7, 5))).toBe(3);
    // it went up through the door at (7, 5)
    expect(leads(cfg, at(7, 6), at(2, 1))).toBe(0);
  });
  it('straight on and round the edge', () => {
    expect(leads(cfg, at(4, 4), at(5, 4))).toBe(1);
    expect(leads(cfg, at(9, 4), at(0, 4))).toBe(1);
    expect(leads(cfg, at(0, 4), at(9, 4))).toBe(3);
    expect(leads(cfg, at(4, 0), at(4, 7))).toBe(0);
    expect(leads(cfg, at(4, 7), at(4, 0))).toBe(2);
  });
});

describe('the first level’s hand (D-228)', () => {
  it('is right at the moment it is shown: whoever does at once as it says eats the first apple, wherever it lies', () => {
    let turns = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const cfg = configFromLevel(levelById('u1-1')!, seed);
      const s = createGame(cfg);
      const r = new SnakeRenderer(fakeCanvas(), readPalette(document.body));
      r.setConfig(cfg);
      r.resize(390, 640, 1);
      let way: string | null = null;
      const keys = { on: true, draw: (_: unknown, need: string | null) => { way = need; } } as unknown as Parameters<SnakeRenderer['first']>[0];
      const apple = s.items[0]!.id;
      for (let i = 0; i < 60 && s.items.some((it) => it.id === apple); i++) {
        r.first(keys, s, 1000);
        if (way) { turns++; queueTurn(s, (['up', 'right', 'down', 'left'].indexOf(way)) as 0 | 1 | 2 | 3); }
        tick(s);
        expect(s.status, `seed ${seed}`).toBe('playing');
      }
      expect(s.items.some((it) => it.id === apple), `seed ${seed}`).toBe(false);
    }
    expect(turns).toBeGreaterThan(80);
  });
});
