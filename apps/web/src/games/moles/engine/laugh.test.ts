import { describe, expect, it } from 'vitest';
import { SHARP, SMALL, botMove } from './bot';
import { configForEndless, configFromLevel } from './config';
import { CROSS_STEPS, HOP_STEPS, JOIN_STEPS, LINGER_STEPS, MOST_BALLS, MOST_CHAIN, MOST_CHAIN_BIG, POINTS, RING_STEPS, RISE_STEPS, createGame, letGo, reachAt, rollSteps, tapAt, tick } from './game';
import { LEVELS, teachesLaugh } from './levels';
import type { GameEvent, GameState, Kind } from './types';

/** A quiet 3 by 3 garden whose first ball takes `laugh` moles: nothing comes by itself. */
function garden(laugh: number | undefined = 3, cols = 3): GameState {
  const s = createGame({
    mode: 'adventure', levelId: 't', seed: 7, grid: { cols, rows: 3 }, carrots: 5, oops: 3, friends: true, goal: { kind: 'count', n: 99 },
    plan: { sec: 60, gap: [2, 2], stay: [2, 2], tell: 0.5, cap: 3, atOnce: 1, mix: { mole: 1 }, first: [], gifts: [], rows: 0, ease: 0 }, pace: null, par: { score: 100, mistakes: 1 }, laugh,
  });
  s.script = [];
  return s;
}
const put = (s: GameState, i: number, kind: Kind, over: Partial<GameState['holes'][number]> = {}): void => {
  Object.assign(s.holes[i]!, { kind, phase: 'up', t: RISE_STEPS, len: 1e6, hp: kind === 'helmet' ? 2 : 1, who: 0, stage: 0, safe: false, march: 0, how: 'left', hitAt: -1000, ...over });
};
const steps = (s: GameState, n: number): GameEvent[] => { const all: GameEvent[] = []; for (let i = 0; i < n; i++) all.push(...tick(s)); return all; };
/** A mole comes out of burrow `i` and is tickled. */
const laughs = (s: GameState, i: number, kind: Kind = 'mole'): GameEvent[] => { put(s, i, kind); tapAt(s, i); return steps(s, 1); };
const of = <T extends GameEvent['type']>(ev: readonly GameEvent[], type: T) => ev.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);
/** So many moles tickled one right after another. */
const chain = (s: GameState, n: number): GameEvent[] => Array.from({ length: n }, (_, i) => laughs(s, i % 6)).flat();

describe('laughter that catches (D-284)', () => {
  it('rolls into a ball when enough moles laugh one after another, and the ball waits in the barrow', () => {
    const s = garden(3);
    expect(of(laughs(s, 4), 'laugh')).toEqual([{ type: 'laugh', hole: 4, n: 1, need: 3 }]);
    steps(s, RING_STEPS - 2);
    expect(of(laughs(s, 0), 'laugh')).toMatchObject([{ hole: 0, n: 2 }]);
    expect(s.balls).toBe(0);
    steps(s, RING_STEPS - 2);
    expect(of(laughs(s, 8), 'ball')).toEqual([{ type: 'ball', hole: 8, balls: 1, from: [4, 0, 8] }]);
    expect([s.balls, s.laugh.left]).toEqual([1, 0]);
    // it waits for the child, however long
    steps(s, 1500);
    expect(s.balls).toBe(1);
  });

  it('dies away when nobody laughs in time: the next one begins again', () => {
    const s = garden(2);
    laughs(s, 4);
    steps(s, RING_STEPS);
    expect(s.laugh.at).toEqual([]);
    expect(of(laughs(s, 0), 'laugh')).toMatchObject([{ n: 1 }]);
    expect(s.balls).toBe(0);
  });

  it('rings on through the tap that takes off a pot or wakes a sleepy mole', () => {
    for (const kind of ['helmet', 'sleepy'] as const) {
      const s = garden(2);
      laughs(s, 4);
      steps(s, RING_STEPS - 2);
      expect(of(laughs(s, 0, kind), 'laugh'), kind).toEqual([]);
      expect([s.laugh.at, s.laugh.left > RING_STEPS - 3], kind).toEqual([[4], true]);
    }
  });

  it('asks one mole more of each ball made, up to a most, and keeps two balls at most', () => {
    const s = garden(2);
    const needs: number[] = [];
    for (let k = 0; k < 7; k++) { needs.push(s.laugh.need); chain(s, s.laugh.need); expect(s.balls).toBe(1); s.balls = 0; steps(s, RING_STEPS + 1); }
    expect(needs).toEqual([2, 3, 4, 5, MOST_CHAIN, MOST_CHAIN, MOST_CHAIN]);
    // (two more each time in the big garden, where many are out at once)
    const big = garden(4, 4);
    const more: number[] = [];
    for (let k = 0; k < 4; k++) { more.push(big.laugh.need); chain(big, big.laugh.need); big.balls = 0; }
    expect(more).toEqual([4, 6, MOST_CHAIN_BIG, MOST_CHAIN_BIG]);
    s.balls = MOST_BALLS;
    expect(of(chain(s, 9), 'ball')).toEqual([]);
    expect([s.balls, s.laugh.need]).toEqual([MOST_BALLS, MOST_CHAIN]);
  });

  it('does not come of a friend tapped, nor in a garden before its level', () => {
    const s = garden(2);
    laughs(s, 4);
    expect(of(laughs(s, 0, 'friend'), 'laugh')).toEqual([]);
    const none = garden(0);
    expect(chain(none, 6).filter((e) => e.type === 'laugh' || e.type === 'ball')).toEqual([]);
    letGo(none);
    expect(of(steps(none, 2), 'roll')).toEqual([]);
  });

  it('comes with the second unit’s third level, where two are enough, with three from the next on, and with four in the big garden', () => {
    for (const l of LEVELS) expect(configFromLevel(l).laugh ?? 0, l.id).toBe(l.unit === 1 || (l.unit === 2 && l.index < 3) ? 0 : l.id === 'u2-3' ? 2 : l.unit === 2 ? 3 : 4);
    for (const d of ['calm', 'classic', 'turbo'] as const) expect(configForEndless(d, 1).laugh).toBe(d === 'turbo' ? 4 : 3);
    // the levels whose cards show it: where the number is new
    expect(LEVELS.filter(teachesLaugh).map((l) => l.id)).toEqual(['u2-3', 'u2-4', 'u3-1']);
  });
});

describe('the ball let go', () => {
  it('makes every mole that is out laugh, from the barrow on, a pot or a nightcap no matter; friends and gifts it leaves', () => {
    const s = garden();
    const who: Kind[] = ['mole', 'helmet', 'sleepy', 'gold', 'friend', 'sun', 'quick', 'mole', 'mole'];
    who.forEach((k, i) => put(s, i, k));
    // (a burrow is free: a sleepy mole a finger nudged would tunnel there)
    Object.assign(s.holes[7]!, { kind: null });
    s.balls = 1;
    letGo(s);
    const at = new Map<number, number>();
    const all: GameEvent[] = [];
    for (let t = 1; s.balls || s.roll; t++) for (const e of tick(s)) { all.push(e); if (e.type === 'tickle') at.set(e.hole, t); }
    expect([...at.keys()].sort()).toEqual([0, 1, 2, 3, 6, 8]);
    for (const [i, t] of at) expect(t, `burrow ${i}`).toBe(reachAt(i, 3, 3, false));
    // the nearest first, the far corner last, all within the crossing
    expect(at.get(8)!).toBeLessThan(at.get(3)!);
    expect(at.get(0)!).toBe(Math.max(...at.values()));
    expect(at.get(0)!).toBe(HOP_STEPS + CROSS_STEPS);
    expect(of(all, 'pot')).toEqual([{ type: 'pot', hole: 1, wave: true }]);
    expect(of(all, 'tickle').every((e) => e.wave)).toBe(true);
    expect(of(all, 'rolled')).toEqual([{ type: 'rolled', big: false, n: 6 }]);
    expect([s.oops, s.holes[4]!.kind, s.holes[4]!.phase, s.holes[5]!.phase, s.power.double]).toEqual([0, 'friend', 'up', 'up', 0]);
  });

  it('gives each laugh what a finger would have, combo and all, but makes no new ball of them', () => {
    const s = garden(2);
    put(s, 8, 'mole'); put(s, 0, 'gold');
    s.balls = 1;
    letGo(s);
    const ev = of(steps(s, 60), 'tickle');
    expect(ev.map((e) => e.points)).toEqual([POINTS.mole, POINTS.gold * 2]);
    expect([s.balls, s.tickled, s.combo, s.laugh.at]).toEqual([0, 2, 2, []]);
  });

  it('brings out the one whose crumbs stir, who laughs once it is out', () => {
    const s = garden();
    put(s, 4, 'mole', { phase: 'tell', t: 0, len: 400 });
    s.balls = 1;
    letGo(s);
    const ev = steps(s, rollSteps(false));
    expect(of(ev, 'up')).toHaveLength(1);
    expect(of(ev, 'tickle')).toMatchObject([{ hole: 4, wave: true }]);
  });

  it('is gone once it has passed: who comes later is left; the laughter of two stays, and whoever comes out laughs', () => {
    for (const balls of [1, 2]) {
      const s = garden();
      s.balls = balls;
      letGo(s);
      const all = steps(s, CROSS_STEPS + JOIN_STEPS + 1);
      expect(of(all, 'roll')).toEqual([{ type: 'roll', big: balls === 2 }]);
      expect(s.balls).toBe(0);
      put(s, 4, 'mole', { t: 0 });
      const late = steps(s, LINGER_STEPS + 1);
      expect(of(late, 'tickle').map((e) => e.hole)).toEqual(balls === 2 ? [4] : []);
      expect(of([...all, ...late], 'rolled')).toMatchObject([{ n: balls - 1 }]);
      expect(s.roll).toBeNull();
    }
  });

  it('calls the next moles up where hardly anyone is out, off the round’s own count: nobody comes twice', () => {
    const s = garden(2);
    const at = (kind: Kind, sec: number, hole = -1) => ({ at: s.step + sec * 60, kind, hole });
    // (a friend is not called, nor a row, which has its own time, nor one still far off)
    s.script = [at('friend', 1), at('mole', 2), at('quick', 3), at('mole', 4), at('mole', 5, 0), at('gold', 7)];
    s.balls = 1;
    letGo(s);
    const ev = steps(s, rollSteps(false));
    expect(of(ev, 'tickle').map((e) => e.kind).sort()).toEqual(['mole', 'quick']);
    expect(s.script.map((q) => q.kind)).toEqual(['friend', 'mole', 'mole', 'gold']);
    // (one that is due only long after stays where it is, and the ball goes home)
    const far = garden(2);
    far.script = [{ at: far.step + 7 * 60, kind: 'mole', hole: -1 }];
    far.balls = 1; letGo(far);
    steps(far, rollSteps(false));
    expect([far.script.length, far.balls]).toEqual([1, 1]);
    // with one out it calls one, with two nobody
    for (const out of [1, 2]) {
      const g = garden(2);
      for (let i = 0; i < out; i++) put(g, i, 'mole');
      g.script = [2, 3, 4].map((sec) => ({ at: g.step + sec * 60, kind: 'mole', hole: -1 }));
      g.balls = 1; letGo(g);
      expect(of(steps(g, rollSteps(false)), 'tickle'), `${out} out`).toHaveLength(2);
      expect(g.script).toHaveLength(1 + out);
    }
  });

  it('calls them in endless too, before the next pause, and two gardens stay at the same turn', () => {
    const alone = createGame(configForEndless('calm', 5));
    alone.balls = 1; letGo(alone);
    const wait = alone.spawnIn;
    const ev = steps(alone, 1);
    expect(of(ev, 'tell')).toHaveLength(2);
    expect(alone.spawnIn).toBeGreaterThan(wait + 60);

    const cfg = { ...configForEndless('calm', 5), shared: true };
    const [a, b] = [createGame(cfg), createGame(cfg)];
    a.balls = 1; letGo(a);
    const told = [steps(a, 1), steps(b, 1)].map((e) => of(e, 'tell').length);
    expect(told).toEqual([2, 0]);
    const called = a.early.length;
    expect(called).toBe(2);
    let [na, nb] = [0, 0];
    for (let i = 0; i < 1200; i++) { na += of(steps(a, 1), 'tell').length; nb += of(steps(b, 1), 'tell').length; expect([a.turns, a.spawnIn]).toEqual([b.turns, b.spawnIn]); }
    expect(a.early).toEqual([]);
    expect(na).toBe(nb - called);
  });

  it('rolls home into the barrow when it has met nobody all the same', () => {
    for (const n of [1, 2]) {
      const s = garden(2);
      s.balls = n; letGo(s);
      expect(s.balls).toBe(n);
      const ev = steps(s, rollSteps(n > 1));
      expect(of(ev, 'rolled')).toEqual([{ type: 'rolled', big: n > 1, n: 0 }]);
      expect(s.balls).toBe(n);
    }
  });

  it('rings longer where it is met, for slow hands', () => {
    // (longest where it is met; two seconds after it, so that slow hands catch one there too)
    for (const l of LEVELS) expect(l.ring, l.id).toBe(l.unit === 1 || (l.unit === 2 && l.index < 3) ? undefined : l.id === 'u2-3' ? 150 : 120);
    const s = createGame(configFromLevel(LEVELS.find((l) => l.id === 'u2-3')!));
    s.script = [];
    laughs(s, 4); steps(s, 140); laughs(s, 0);
    expect(s.balls).toBe(1);
  });

  it('waits its turn: one made while another rolls is let go after it', () => {
    const s = garden();
    s.balls = 1;
    letGo(s);
    steps(s, 2);
    s.balls = 1;
    letGo(s);
    expect(of(steps(s, 2), 'roll')).toEqual([]);
    expect(s.balls).toBe(1);
  });
});

describe('the bot with the ball', () => {
  it('lets it go when enough moles are out for it, or as the round ends', () => {
    const s = garden();
    s.balls = 1;
    put(s, 0, 'mole', { t: 100 }); put(s, 1, 'friend', { t: 100 }); put(s, 2, 'mole', { t: 100 });
    botMove(s, SHARP);
    expect(s.letGo).toBe(false);
    // (a full barrow makes room for the next one sooner)
    for (const more of [() => put(s, 3, 'mole', { t: 100 }), () => { put(s, 3, 'friend', { t: 100 }); s.balls = 2; }]) {
      more();
      s.taps.length = 0;
      s.tapAt = -100;
      s.letGo = false;
      botMove(s, SHARP);
      expect(s.letGo).toBe(true);
    }
  });

  it('makes and uses them at a small child’s pace', () => {
    const s = createGame(configFromLevel(LEVELS.find((l) => l.id === 'u2-4')!));
    let made = 0; let went = 0;
    while (s.status === 'playing') { botMove(s, SMALL); for (const e of tick(s)) { if (e.type === 'ball') made++; if (e.type === 'roll') went++; } }
    expect([s.status, made > 0, went > 0]).toEqual(['won', true, true]);
  });
});
