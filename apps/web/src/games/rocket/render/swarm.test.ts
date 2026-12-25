import { describe, expect, it } from 'vitest';
import { MOST, Swarm } from './swarm';

const FLOOR = 9.8;
/** The rocket at a time: on along the course with climbs and falls, back a little now and then. */
const flight = (t: number) => ({ x: 3 + t * 3 + Math.sin(t * 1.7) * 2.2, y: 5 + Math.sin(t * 1.1) * 3.5 });
/** A flight of `sec` seconds at 60 frames a second, a firefly caught each `every` seconds; `look` sees every frame. */
function fly(sec: number, every: number, look: (s: Swarm, at: { x: number; y: number }, now: number) => void = () => {}): { s: Swarm; at: { x: number; y: number }; now: number } {
  const s = new Swarm();
  s.begin();
  let at = flight(0);
  let now = 0;
  for (let i = 0; i <= sec * 60; i++) {
    now = 10_000 + (i * 1000) / 60;
    at = flight(i / 60);
    if (i && i % Math.round(every * 60) === 0) s.join(at.x + 0.6, at.y, now);
    s.step(at.x, at.y, FLOOR, 1 / 60);
    look(s, at, now);
  }
  return { s, at, now };
}

describe('the fireflies that fly along', () => {
  it('take their places one behind another as they are caught, twelve at the most, and stay close behind the rocket', () => {
    let most = 0;
    const { s, at, now } = fly(20, 0.5, (w) => { most = Math.max(most, w.n); });
    expect(most).toBe(MOST);
    const line = Array.from({ length: s.n }, (_, i) => ({ ...s.seen(i, now, true)! }));
    line.forEach((p, i) => {
      const before = i ? line[i - 1]! : at;
      expect(Math.hypot(p.x - before.x, p.y - before.y)).toBeLessThanOrEqual((i ? 0.4 : 0.85) + 0.12);
    });
    // spread out, not in a heap
    expect(at.x - line[MOST - 1]!.x).toBeGreaterThan(1.5);
  });

  it('never fly ahead of the rocket, where what comes is seen, nor into the grass; only a caught one comes from there', () => {
    fly(30, 0.8, (s, at, now) => {
      for (let i = 0; i < s.n; i++) {
        const p = s.seen(i, now, true)!;
        expect(p.x).toBeLessThan(at.x);
        expect(p.y).toBeLessThanOrEqual(FLOOR);
      }
    });
  });

  it('hang in a line behind a rocket that waits', () => {
    const s = new Swarm();
    for (let i = 0; i < 5; i++) s.join(6, 5, 0);
    for (let i = 0; i < 240; i++) s.step(5, 5, FLOOR, 1 / 60);
    const xs = Array.from({ length: 5 }, (_, i) => s.seen(i, 5000, true)!.x);
    for (let i = 1; i < 5; i++) expect(xs[i - 1]! - xs[i]!).toBeGreaterThan(0.2);
  });

  it('scatter when a burr stings and are back in their places a second later; with reduced motion they stay', () => {
    const { s, now: end } = fly(6, 0.5);
    const now = end + 1000; // (the last one caught has come to its place)
    const from = (t: number, still: boolean) => Math.max(...Array.from({ length: s.n }, (_, i) => { const p = { ...s.seen(i, now + t, still)! }; const q = s.seen(i, now + t, true)!; return Math.hypot(p.x - q.x, p.y - q.y); }));
    const calm = from(200, false);
    s.scare(now);
    expect(from(200, false)).toBeGreaterThan(calm + 1);
    expect(from(200, true)).toBe(0);
    expect(from(1200, false)).toBeLessThan(0.2);
  });

  it('make a heart over the rocket that has landed, under it near the sky’s top, and a ring round it while they are few or it is lost', () => {
    const places = (count: number, won: boolean, y: number) => {
      const s = new Swarm();
      for (let i = 0; i < count; i++) s.join(20, y, 0);
      s.step(20, y, FLOOR, 1 / 60);
      s.gather(won, 20, y, 0, 1000);
      return Array.from({ length: count }, (_, i) => ({ ...s.seen(i, 4000, true)! }));
    };
    const over = places(12, true, 8.3);
    expect(Math.max(...over.map((p) => p.y))).toBeLessThan(8.3 - 0.95);
    // two lobes and a point: the widest part is above the middle, and the lowest light is in the middle
    const low = over.reduce((a, b) => (b.y > a.y ? b : a));
    expect(Math.abs(low.x - 20)).toBeLessThan(0.35);
    const wide = over.reduce((a, b) => (Math.abs(b.x - 20) > Math.abs(a.x - 20) ? b : a));
    expect(wide.y).toBeLessThan((low.y + Math.min(...over.map((p) => p.y))) / 2);
    // no two on one spot
    over.forEach((p, i) => over.slice(i + 1).forEach((q) => expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(0.25)));
    expect(Math.min(...places(12, true, 1.5).map((p) => p.y))).toBeGreaterThan(1.5);
    for (const ring of [places(4, true, 8.3), places(12, false, 8.3)]) for (const p of ring) expect(Math.hypot(p.x - 20, p.y - 8.2)).toBeCloseTo(1.2, 5);
  });
});
