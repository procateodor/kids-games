import { beforeAll, describe, expect, it, vi } from 'vitest';
import { configForEndless, configFromLevel } from '../engine/config';
import { RIDE, createGame, groundAt, setPedal, tick } from '../engine/game';
import { LEVELS, levelById } from '../engine/levels';
import type { Ghost } from '../../kit/duel';
import { readPalette } from './palette';
import { HillsRenderer } from './renderer';
import { bodyLift } from './springs';

/** A path of its own, which jsdom has none of. */
class Shape {}
beforeAll(() => { vi.stubGlobal('Path2D', Shape); });

/** A canvas whose 2D context does nothing but note its fills (jsdom has none): enough to size the land and read its layout. */
function fakeCanvas(fills: number[][] = []): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  const ctx = new Proxy({}, {
    get: (_, key) => (key === 'fillRect' ? (...a: number[]) => { fills.push(a); } : () => undefined),
    set: () => true,
  });
  cv.getContext = (() => ctx) as unknown as HTMLCanvasElement['getContext'];
  return cv;
}

/** What the play is laid out by, and where the camera stands after a frame. */
const layoutOf = (r: HillsRenderer) => {
  const p = r as unknown as { cell: number; at: number; cam: number; camY: number };
  return [p.cell, p.at, p.cam, p.camY];
};

describe('the hills drawn full screen (D-177)', () => {
  it.each([[320, 448], [390, 724], [844, 330], [568, 260], [1280, 680], [2560, 1320]] as const)('a box of %d × %d is laid out and followed as it was; only the canvas grows to the screen', (w, h) => {
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    const s = createGame(cfg);
    // a little way along the land, so the camera has somewhere to go
    for (let i = 0; i < 120; i++) { setPedal(s, 1); tick(s); }
    const bleed = { top: 120, right: 30, bottom: 84, left: 30 };
    const plain = new HillsRenderer(fakeCanvas(), readPalette(document.body));
    plain.setConfig(cfg);
    plain.resize(w, h, 1);
    const full = new HillsRenderer(fakeCanvas(), readPalette(document.body));
    full.setConfig(cfg);
    full.resize(w, h, 1, bleed);
    expect(layoutOf(full)).toEqual(layoutOf(plain));
    plain.draw(s, 1, 1000);
    full.draw(s, 1, 1000);
    expect(layoutOf(full)).toEqual(layoutOf(plain));
    // (the fake canvas keeps the sizes it is given)
    const store = (r: HillsRenderer) => (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect([store(plain).width, store(plain).height]).toEqual([w, h]);
    expect([store(full).width, store(full).height]).toEqual([w + 60, h + 204]);
  });

  it('paints the sky to the screen\'s edges, in the box\'s own coordinates', () => {
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    const fills: number[][] = [];
    const r = new HillsRenderer(fakeCanvas(fills), readPalette(document.body));
    r.setConfig(cfg);
    r.resize(844, 330, 1, { top: 60, right: 0, bottom: 0, left: 0 });
    r.draw(createGame(cfg), 1, 1000);
    // (`+ 0`: the left edge is −0 where nothing bleeds to the left)
    expect(fills[0]!.map((n) => n + 0)).toEqual([0, -60, 844, 390]);
  });

  it('caps the whole screen at about four million pixels, not the box alone', () => {
    const r = new HillsRenderer(fakeCanvas(), readPalette(document.body));
    r.resize(2400, 1300, 2, { top: 120, right: 80, bottom: 20, left: 80 });
    const cv = (r as unknown as { canvas: HTMLCanvasElement }).canvas;
    expect(cv.width * cv.height).toBeLessThanOrEqual(4_210_000);
    expect(cv.width / cv.height).toBeCloseTo(2560 / 1440, 2);
  });
});

describe('the friend who waits where the last endless run ended', () => {
  it('is passed once; a very short run leaves him where he was, and a level has nobody', () => {
    const r = new HillsRenderer(fakeCanvas(), readPalette(document.body));
    const classic = configForEndless('classic', 1);
    r.setConfig(classic);
    expect(r.meets(500, 10)).toBe(false);
    r.ended(300);
    r.setConfig(classic);
    expect([299, 300, 301].map((at) => r.meets(at, 20))).toEqual([false, true, false]);
    r.ended(12);
    r.setConfig(classic);
    expect(r.meets(299, 30)).toBe(false);
    expect(r.meets(310, 30)).toBe(true);
    // each pace has its own, and a level none
    r.setConfig(configForEndless('calm', 1));
    expect(r.meets(9999, 40)).toBe(false);
    r.setConfig(configFromLevel(LEVELS[0]!, 1));
    r.ended(300);
    r.setConfig(configFromLevel(LEVELS[0]!, 1));
    expect(r.meets(9999, 50)).toBe(false);
  });
});

describe('the sign to let a pedal go (D-233)', () => {
  it('comes over the car while the pedal held lifts its nose, before it is up on its tail; not on level land, and it goes when the pedal is let go', () => {
    let hands = 0;
    const cv = document.createElement('canvas');
    cv.getContext = (() => new Proxy({}, { get: (_, k) => (k === 'fill' ? (p: unknown) => { if (p instanceof Shape) hands++; } : () => undefined), set: () => true })) as unknown as HTMLCanvasElement['getContext'];
    const r = new HillsRenderer(cv, readPalette(document.body));
    const cfg = configFromLevel(levelById('u1-1')!, 1);
    r.setConfig(cfg);
    r.resize(390, 724, 1);
    const s = createGame(cfg);
    let now = 1000;
    const shown = () => { hands = 0; now += 16; r.draw(s, 1, now); return hands > 0; };
    setPedal(s, 1);
    tick(s);
    expect(shown()).toBe(false);
    s.a = -0.8;
    expect(s.reared).toBe(false);
    expect(shown()).toBe(true);
    setPedal(s, 0);
    now += 400;
    expect(shown()).toBe(false);
  });
});

describe('the other child’s car, where two play at once', () => {
  const run = () => { const s = createGame(configForEndless('calm', 5)); for (let i = 0; i < 400; i++) { setPedal(s, i % 90 < 50 ? 1 : 0); tick(s); } return s; };
  /** What is drawn of a car that stands `ahead` cells from one's own, `up` over the land, `lean` to it. */
  const seen = (ahead: number, up = 0, lean = 0, floats = 0, [w, h]: readonly [number, number] = [512, 690]) => {
    const s = run();
    const r = new HillsRenderer(fakeCanvas(), readPalette(document.body));
    r.setConfig(s.cfg);
    r.resize(w, h, 1);
    const now = [s.x + ahead, up, lean, floats];
    const drawn: { what: string; x: number; y: number; look?: string; size?: number }[] = [];
    const g = {
      now, was: now, share: 1, at: (i: number) => now[i]!, shape: () => {}, band: () => {},
      figure: (_c: unknown, x: number, y: number, _r: number, look: string, _p: unknown, size: number) => drawn.push({ what: 'car', x, y, look, size }),
      mark: (_c: unknown, x: number, y: number, angle: number) => drawn.push({ what: 'mark', x, y, look: angle ? 'back' : 'on' }),
    } as unknown as Ghost;
    r.draw(s, 1, 1000, undefined, g);
    const v = r as unknown as { cell: number; cam: number; camY: number };
    return { s, drawn, cell: v.cell, place: (x: number, y: number) => [(x - v.cam) * v.cell, (y - v.camY) * v.cell] as const };
  };
  it('stands where it truly is on the same land, as high over it as it is', () => {
    for (const [ahead, up] of [[0, 0], [2, 0], [3, 1.2], [-0.2, 0]] as const) {
      const { s, drawn, place } = seen(ahead, up);
      const [x, y] = place(s.x + ahead, groundAt(s.land, s.x + ahead) - RIDE - up);
      expect(drawn).toHaveLength(1);
      expect(drawn[0]!.size).toBe(1);
      expect(drawn[0]!.x).toBeCloseTo(x, 3);
      expect(drawn[0]!.y).toBeCloseTo(y, 3);
    }
  });
  it('waits smaller at its edge where it is out of the picture, whole inside it, with a mark that points to it', () => {
    for (const box of [[512, 690], [1024, 300], [768, 420]] as const) for (const [ahead, way] of [[60, 'on'], [-9, 'back']] as const) {
      const { drawn: [car, mark], cell } = seen(ahead, 0, 0, 0, box);
      expect(car!.size).toBeCloseTo(0.6);
      expect(car!.x - 1.2 * cell * 0.6).toBeGreaterThanOrEqual(0);
      expect(car!.x + 1.2 * cell * 0.6).toBeLessThanOrEqual(box[0]);
      expect(car!.x > box[0] / 2).toBe(way === 'on');
      expect(mark).toMatchObject({ what: 'mark', look: way });
      expect(car!.y).toBeGreaterThan(0);
      expect(car!.y).toBeLessThan(box[1]);
    }
  });
  it('makes no more pictures than are kept, whichever way up it is', () => {
    const looks = new Set<string>();
    for (let a = -7; a < 7; a += 0.11) looks.add(seen(2, 0, a).drawn[0]!.look!);
    for (let a = -0.3; a < 0.3; a += 0.05) looks.add(seen(2, 1, a, 1).drawn[0]!.look!);
    expect(looks.size).toBeLessThanOrEqual(30);
  });
});

describe('the springs, drawn (D-285)', () => {
  it('each turn lifts the body, a leap throws it off its wheels and brings it home; with motion off it only stands as high as it is wound', () => {
    expect([0, 1, 2].map((n) => bodyLift(n, 1e9, 1e9, 0, false))).toEqual([0, 0.2, 0.4]);
    // no jump between two frames, from the turn to the leap and home
    for (const f of [(t: number) => bodyLift(1, t, 1e9, 0, false), (t: number) => bodyLift(0, 1e9, t, 2, false)]) {
      let was = f(0);
      for (let t = 0; t < 900; t += 16) { const h = f(t); expect(Math.abs(h - was)).toBeLessThan(0.2); was = h; }
    }
    expect(bodyLift(0, 1e9, 90, 2, false)).toBeCloseTo(0.8, 1);
    expect(bodyLift(0, 1e9, 700, 2, false)).toBe(0);
    expect(bodyLift(0, 1e9, 90, 2, true)).toBe(0);
  });
});
