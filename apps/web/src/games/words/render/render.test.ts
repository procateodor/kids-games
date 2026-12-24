import { describe, expect, it } from 'vitest';
import { crate, level, rest, run, typed } from '../dev/testing';
import { ask, reach, submit, tap } from '../engine/game';
import { LEVELS } from '../engine/levels';
import type { GameState } from '../engine/types';
import { layoutCrate, layoutLevel, seatAt } from './layout';
import { readPalette } from './palette';
import { WordsRenderer } from './renderer';

/** A canvas whose 2D context does nothing but note its calls (jsdom has no 2D canvas). */
function fake() {
  const calls: string[] = [];
  const ctx = new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => (k in t ? t[k] : k === 'measureText' ? () => ({ width: 20 }) : (...a: unknown[]) => { calls.push(k === 'fillText' ? `text:${String(a[0])}` : String(k)); }),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { canvas: { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement, calls };
}
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = (() => null) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  (globalThis as unknown as { Path2D: unknown }).Path2D ??= class {};
});
function make(s: GameState, w = 390, h = 734) {
  const f = fake();
  const r = new WordsRenderer(f.canvas, readPalette(document.body));
  r.setPalette(readPalette(document.body), 'sans-serif'); r.resize(w, h, 1); r.reset(s);
  return { r, ...f };
}
const BOXES = [[320, 458], [390, 734], [844, 320], [768, 900], [1280, 730], [568, 230]] as const;

describe('where everything stands', () => {
  it.each(BOXES)('at %i by %i every letter is a finger wide, apart from the others and on the screen', (w, h) => {
    for (const l of LEVELS) for (const loc of ['ro', 'en'] as const) {
      const s = level(l.id, loc); const n = s.stones.length;
      const lay = layoutLevel(w, h, s.cells, s.slots, n);
      const r = lay.field!.r;
      expect(r * 2, l.id).toBeGreaterThanOrEqual(44);
      const at = Array.from({ length: n }, (_, i) => seatAt(lay, i, n));
      at.forEach((p, i) => {
        expect(p.x - r).toBeGreaterThanOrEqual(0); expect(p.x + r).toBeLessThanOrEqual(w); expect(p.y + r).toBeLessThanOrEqual(h);
        for (const q of at.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(r * 2);
        // a straight line between two letters leaves every third one alone
        for (const q of at) for (const m of at) {
          if (q === p || m === p || m === q) continue;
          const dx = q.x - p.x; const dy = q.y - p.y; const k = Math.max(0, Math.min(1, ((m.x - p.x) * dx + (m.y - p.y) * dy) / (dx * dx + dy * dy)));
          expect(Math.hypot(p.x + dx * k - m.x, p.y + dy * k - m.y), `${l.id} ${loc} ${n}`).toBeGreaterThan(r * 0.8);
        }
      });
      // and the board is all on the screen
      const t = lay.tray!;
      const cells = [...s.cells, ...s.slots.map((q) => ({ x: q.px, y: q.py }))].map((c) => (t.flip ? { x: t.x + c.y * t.cell, y: t.y + c.x * t.cell } : { x: t.x + c.x * t.cell, y: t.y + c.y * t.cell }));
      for (const c of cells) { expect(c.x - t.cell / 2).toBeGreaterThanOrEqual(0); expect(c.x + t.cell / 2).toBeLessThanOrEqual(w); expect(c.y - t.cell / 2).toBeGreaterThanOrEqual(0); }
    }
  });
  it.each(BOXES)('at %i by %i the crate’s stones are a finger wide and the crate is on the screen', (w, h) => {
    for (const n of [18, 23, 27]) {
      const { crate: c } = layoutCrate(w, h, n);
      if (h > 300) expect(c!.unit * 0.93, `${n}`).toBeGreaterThanOrEqual(44);
      expect(c!.x).toBeGreaterThan(0); expect(c!.x + c!.w * c!.unit).toBeLessThan(w); expect(c!.floor).toBeLessThan(h);
      expect(c!.floor - c!.rim * c!.unit).toBeGreaterThan(0);
    }
  });
});

describe('the picture', () => {
  it('draws a whole level: the line, the flight, the pictures, a try that finds nothing, help and the win', () => {
    for (const still of [false, true]) {
      const s = level('u1-4'); const { r, calls } = make(s);
      r.reducedMotion = still;
      let now = 0;
      const go = (steps: number) => { for (let i = 0; i < steps; i++) { now += 1000 / 60; r.onEvents(run(s, 1), s, now); r.draw(s, 1, now); } };
      go(40);
      typed(s, 'aes'); r.finger = { x: 100, y: 500 }; go(6); r.finger = null; submit(s); go(60);
      ask(s, 1); go(40);
      typed(s, 'case'); submit(s); go(80);
      for (const w of ['ceas', 'sac', 'ace']) { typed(s, w); go(4); submit(s); go(70); }
      go(90);
      expect(s.status).toBe('won');
      expect(calls).toContain('text:C'); expect(calls).toContain('text:+40');
    }
  });

  it('finds the letter and the picture a finger means', () => {
    const s = level('u1-1'); const { r } = make(s);
    r.draw(s, 1, 16);
    const id = s.stones[1]!.id; const p = r.place(s, id); const rad = r.layout.field!.r;
    expect(r.stoneAt(s, p.x + rad * 0.5, p.y, 0.76)).toBe(id);
    expect(r.stoneAt(s, p.x, p.y + rad * 1.1, 1.16)).toBe(id);
    expect(r.stoneAt(s, 5, 5, 1.16)).toBeNull();
    const t = r.layout.tray!; const q = s.slots[0]!;
    expect(r.pictureAt(s, t.x + q.px * t.cell, t.y + q.py * t.cell)).toBe(0);
    expect(r.pictureAt(s, 2, 700)).toBeNull();
  });

  it('draws the crate: a word held up and gone again, whatever the frames’ pace', () => {
    for (const every of [1, 4]) {
      const s = crate(); const { r, calls } = make(s);
      let now = 0;
      const go = (steps: number) => { for (let i = 0; i < steps; i += every) { now += (1000 / 60) * every; r.onEvents(run(s, every), s, now); r.draw(s, 1, now); } };
      go(300); rest(s);
      const w = s.lying![0]!;
      reach(s, w.ids[0]!); go(4); for (const id of w.ids.slice(1)) tap(s, id); submit(s);
      calls.length = 0;
      go(300);
      expect(calls.some((c) => c.startsWith('text:+'))).toBe(true);
      expect((r as unknown as { shows: unknown[] }).shows).toEqual([]);
    }
  });

  it('a stone lifts the same way at 30, 60 and 120 frames a second', () => {
    const lift = (fps: number) => {
      const s = level('u1-1'); const { r } = make(s);
      for (let i = 0; i <= fps; i++) r.draw(s, 1, (i * 1000) / fps);
      const id = s.stones[0]!.id; reach(s, id);
      for (let i = 1; i <= fps / 10; i++) r.draw(s, 1, 1000 + (i * 1000) / fps);
      return (r as unknown as { poses: Map<number, { lift: number }> }).poses.get(id)!.lift;
    };
    const at = lift(60);
    expect(at).toBeGreaterThan(0.5);
    expect(lift(30)).toBeCloseTo(at, 1);
    expect(lift(120)).toBeCloseTo(at, 1);
  });
});
