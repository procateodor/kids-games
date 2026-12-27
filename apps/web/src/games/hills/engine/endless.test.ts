import { describe, expect, it } from 'vitest';
import { configForEndless } from './config';
import { START_X, createGame, groundAt, landEnd, lieAt, parked, setPedal, tick } from './game';
import type { Difficulty, GameConfig, GameState, HillsEvent } from './types';

/** The road of an endless run as far as `cells`, laid without driving it: what it is made of comes back in `seen`. */
function laid(cfg: GameConfig, cells: number, seen: (s: GameState) => void) {
  const s = createGame(cfg);
  while (s.far < cells) {
    s.status = 'playing';
    Object.assign(s, parked(s.land, s.far + 6));
    tick(s);
    seen(s);
  }
  return s;
}
/** A plain careful hand: the gas, off it when the nose is up, the brake when it is high. */
function plain(s: GameState): -1 | 0 | 1 {
  const up = lieAt(s.land, s.x) - s.a;
  return up > 0.6 ? -1 : up > 0.3 || s.vx > 6.5 ? 0 : 1;
}

describe('an endless run', () => {
  it.each(['calm', 'classic', 'turbo'] as Difficulty[])('%s: however long it gets, no hill is too steep for a car that stands at its foot', (d) => {
    let feet = 0;
    let over = 0;
    laid(configForEndless(d, 17), 2400, (s) => {
      const rise = (x: number) => (groundAt(s.land, x) - groundAt(s.land, x + 0.4)) / 0.4;
      if (s.x < 900 || Math.abs(rise(s.x)) > 0.1 || rise(s.x + 2) < 0.15) return;
      feet++;
      const t = structuredClone(s);
      Object.assign(t, parked(t.land, s.x));
      for (let i = 0; i < 60 * 20 && t.status === 'playing' && t.x < s.x + 10; i++) { setPedal(t, plain(t)); tick(t); }
      if (t.x >= s.x + 10) over++;
    });
    expect(feet).toBeGreaterThan(12);
    // (one in fifty rocks at its foot a while and is not over in time)
    expect(over / feet).toBeGreaterThanOrEqual(0.95);
  });

  it('its crests come closer the longer it lasts, but for a calm one', () => {
    /** How many times the road rises and falls by a third of a cell, between two places of ten runs. */
    const crests = (d: Difficulty, from: number, to: number) => {
      let n = 0;
      for (let seed = 1; seed <= 10; seed++) {
        let up = false;
        let last = 0;
        laid(configForEndless(d, seed * 13), to, (s) => {
          for (let x = s.x; x < s.x + 6; x += 0.2) {
            const y = -groundAt(s.land, x);
            if (up ? y > last : y < last) last = y;
            else if (Math.abs(y - last) > 0.35) { if (up && x >= from) n++; up = !up; last = y; }
          }
        });
      }
      return n;
    };
    expect(crests('classic', 400, 600)).toBeGreaterThan(crests('classic', 0, 200) * 1.5);
    expect(crests('turbo', 1000, 1200)).toBeGreaterThan(crests('turbo', 0, 200) * 1.5);
    expect(crests('calm', 400, 600)).toBeLessThan(crests('calm', 0, 200) * 1.3);
  });

  it('every 600 metres or so a summit: flat, with a row of acorns, told once, and an easier range after it', () => {
    const s = createGame(configForEndless('classic', 3));
    const tops: HillsEvent[] = [];
    let flatTop = 0;
    while (s.far < 1500) {
      s.status = 'playing';
      Object.assign(s, parked(s.land, s.far + 6));
      if (s.summit && !s.summit.done && landEnd(s.land) > s.summit.x + 8) {
        flatTop = Math.max(flatTop, Math.abs(groundAt(s.land, s.summit.x - 8) - groundAt(s.land, s.summit.x + 8)));
        expect(s.items.filter((i) => i.kind === 'acorn' && Math.abs(i.x - s.summit!.x) < 12).length).toBeGreaterThanOrEqual(6);
      }
      tops.push(...tick(s).filter((e) => e.type === 'summit'));
    }
    expect(tops.map((e) => 'n' in e && e.n)).toEqual([1, 2]);
    expect(tops[0]!.type === 'summit' && tops[0]!.x).toBeGreaterThan(START_X + 600);
    expect(flatTop).toBeLessThan(0.01);
  });

  it('on a calm one its nose comes down at a hill every time the gas is let go (D-233)', () => {
    /** The gas held until the car is up on its tail, then let go; again and again in one place: how often it was saved. */
    const saves = (d: Difficulty) => {
      const s = createGame(configForEndless(d, 3));
      s.land = { x0: 0, ys: Array.from({ length: 4000 }, () => 0), patches: [] };
      s.items = []; s.logs = [];
      let n = 0;
      for (let go = 0; go < 6 && s.status === 'playing'; go++) {
        Object.assign(s, parked(s.land, START_X), { far: START_X });
        while (s.status === 'playing' && -s.a < 1.3) { setPedal(s, 1); tick(s); }
        for (let i = 0; i < 160 && s.status === 'playing'; i++) { setPedal(s, 0); n += tick(s).filter((e) => e.type === 'saved').length; }
      }
      return [n, s.status];
    };
    expect(saves('calm')).toEqual([6, 'playing']);
    expect(saves('classic')).toEqual([2, 'lost']);
  });
});

describe('the land two share, where both play at once', () => {
  it.each(['calm', 'classic', 'turbo'] as const)('is the same for both however they drive: %s', (pace) => {
    const drive = (gas: (n: number) => boolean) => { const s = createGame(configForEndless(pace, 41)); for (let n = 0; n < 60 * 25; n++) { s.spare = 1; setPedal(s, gas(n) ? 1 : 0); tick(s); } return s; };
    const [a, b] = [drive((n) => n % 90 < 50), drive((n) => n % 40 < 22)];
    expect(a.far).not.toBe(b.far);
    const [from, to] = [Math.max(a.land.x0, b.land.x0), Math.min(landEnd(a.land), landEnd(b.land))];
    expect(to - from).toBeGreaterThan(20);
    for (let x = from; x < to; x += 0.5) expect(groundAt(a.land, x)).toBeCloseTo(groundAt(b.land, x), 6);
    // (not the acorns in the air: those hang where a car's own balloons will take it)
    const ahead = (s: typeof a) => s.items.filter((i) => i.x > Math.max(a.far, b.far) + 4 && i.x < to - 4 && i.y > groundAt(s.land, i.x) - 1.6).map((i) => [i.kind, i.power, i.x.toFixed(3), i.y.toFixed(3)]);
    expect(ahead(a)).toEqual(ahead(b));
    const logs = (s: typeof a) => s.logs.filter((l) => l.x > from && l.x < to).map((l) => l.x.toFixed(3));
    expect(logs(a)).toEqual(logs(b));
  });
});
