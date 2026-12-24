import { botMove, newMind, type Hand } from './bot';
import { AFTER_STEPS, ENTER_STEPS, MERCY, POINTS, TUNE, configFromLevel, createGame, heldLine, newThing, nextLine, tick } from './game';
import { LEVELS, levelById, thingsOf } from './levels';
import { adventureStars, outcomeOf } from './scoring';
import { FOOD, RULES, type GameEvent, type GameState, type Rule, type ThingSpec } from './types';

const HANDS: readonly Hand[] = ['drag', 'stick', 'key'];
const KIND: Record<Rule, ThingSpec> = {
  plain: { kind: 'grisina', rule: 'plain' }, brisk: { kind: 'creanga', rule: 'brisk' }, gentle: { kind: 'turture', rule: 'gentle' },
  hold: { kind: 'ciocolata', rule: 'hold' }, order: { kind: 'ciocolata', rule: 'order', lines: [2, 1] }, beat: { kind: 'turture', rule: 'beat' },
  fro: { kind: 'verde', rule: 'fro' }, spring: { kind: 'nuia', rule: 'spring' },
};
/** A game with things of one rule, its first thing ready to be bent. */
function ready(rule: Rule, n = 2, crumbs = 5): GameState {
  const s = createGame({ ...configFromLevel(LEVELS[0]!), things: Array.from({ length: n }, () => KIND[rule]), crumbs, ease: 1, par: { streak: 1, slips: 0 } });
  for (let i = 0; i < ENTER_STEPS; i++) tick(s);
  expect(s.phase).toBe('work');
  return s;
}
/** Plays `steps` steps with what `hand` writes before each; every event of theirs. */
function play(s: GameState, steps: number, hand: (n: number, s: GameState) => void): GameEvent[] {
  const all: GameEvent[] = [];
  for (let n = 0; n < steps && s.status === 'playing'; n++) { hand(n, s); all.push(...tick(s)); }
  return all;
}
const pull = (perSec: number, to = 1.6) => (n: number, s: GameState) => { s.input.grip = true; s.input.raw = Math.sign(to) * Math.min(Math.abs(to), ((n + 1) * perSec) / 60); };
const free = (_: number, s: GameState) => { s.input.grip = false; s.input.push = 0; };
const key = (down: (n: number) => boolean) => (n: number, s: GameState) => { s.input.push = down(n) ? 1 : 0; };
const kinds = (ev: GameEvent[]) => ev.map((e) => e.type);
const slips = (ev: GameEvent[]) => ev.flatMap((e) => (e.type === 'slip' ? [e.kind] : []));

describe('every rule, with a finger, a stick and one key', () => {
  test.each(LEVELS.flatMap((l) => HANDS.map((h) => [l.id, h] as const)))('%s, %s: all three stars, within a minute, without a slip', (id, hand) => {
    const s = createGame(configFromLevel(levelById(id)!));
    const m = newMind();
    play(s, 60 * 60, () => botMove(s, m, hand));
    expect(s.status).toBe('won');
    expect(s.slips).toBe(0);
    expect(adventureStars(s)).toBe(3);
    expect(s.timeMs).toBeLessThan(60_000);
  });
  test.each(RULES.flatMap((r) => HANDS.map((h) => [r, h] as const)))('the rule %s, %s: three in a row, clean', (rule, hand) => {
    const s = ready(rule, 3);
    const m = newMind();
    play(s, 60 * 60, () => botMove(s, m, hand));
    expect(s).toMatchObject({ status: 'won', slips: 0, maxStreak: 3 });
  });
});

describe('plain', () => {
  test('gives once it is bent far enough, either way; let go before, it goes back and nothing is lost', () => {
    const s = ready('plain', 3);
    expect(kinds(play(s, 30, pull(2, 0.8)))).not.toContain('snap');
    play(s, 40, free);
    expect(s.thing.bend).toBe(0);
    expect(s.slips).toBe(0);
    expect(kinds(play(s, 40, pull(2)))).toContain('snap');
    play(s, AFTER_STEPS + ENTER_STEPS + 4, free);
    const up = play(s, 40, pull(2, -1.6)).find((e) => e.type === 'snap');
    expect(up).toMatchObject({ side: -1, clean: true, streak: 2, points: POINTS.clean + POINTS.streak });
  });
  test('taps add up; a held key does it in under a second', () => {
    const s = ready('plain');
    expect(kinds(play(s, 60 * 6, key((n) => n % 30 < 5)))).toContain('snap');
    expect(kinds(play(ready('plain'), 45, key(() => true)))).toContain('snap');
  });
  test('a finger that stays down goes on to the next thing from where it is; a key has to be pressed again', () => {
    const s = ready('plain');
    play(s, 60 * 3, (_, g) => { g.input.grip = true; g.input.raw = 1.3; });
    expect(s.done).toBe(1);
    expect(s.thing.bend).toBe(0);
    const k = ready('plain');
    play(k, 60 * 3, key(() => true));
    expect(k.done).toBe(1);
    play(k, 2, key(() => false));
    play(k, 60, key(() => true));
    expect(k.done).toBe(2);
  });
});

describe('brisk', () => {
  test('in one go it gives; slowly it warns, then frays, and can be tried again', () => {
    expect(slips(play(ready('brisk'), 40, pull(3)))).toEqual([]);
    const s = ready('brisk');
    const slow = play(s, 100, pull(0.9, 1.1));
    expect(kinds(slow).indexOf('warn')).toBeLessThan(kinds(slow).indexOf('slip'));
    expect(slips(slow)).toEqual(['fray']);
    play(s, 20, free);
    const again = play(s, 40, pull(4)).find((e) => e.type === 'snap');
    expect(again).toMatchObject({ clean: false, points: POINTS.crumbly, streak: 0 });
  });
  test('eased back to straight, the time begins again', () => {
    const s = ready('brisk');
    play(s, 60, pull(3, 0.6));
    play(s, 30, (_, g) => { g.input.raw = 0; });
    expect(slips(play(s, 40, pull(4)))).toEqual([]);
    expect(s.done).toBe(1);
  });
});

describe('gentle', () => {
  test('slowly it gives; a yank crumbles it before it gives, a held key too', () => {
    expect(slips(play(ready('gentle'), 120, pull(1)))).toEqual([]);
    const s = ready('gentle');
    const ev = play(s, 20, pull(8));
    expect(slips(ev)).toEqual(['crumble']);
    expect(kinds(ev)).not.toContain('snap');
    expect(slips(play(ready('gentle'), 60, key(() => true)))).toEqual(['crumble']);
  });
  test('a hand that trembles is not a quick one', () => {
    const s = ready('gentle');
    const ev = play(s, 130, (n, g) => { g.input.grip = true; g.input.raw = (n * 0.9) / 60 + Math.sin(n * 1.9) * 0.02; });
    expect(slips(ev)).toEqual([]);
    expect(s.done).toBe(1);
  });
});

describe('hold', () => {
  test('gives by itself after a second at the mark; pulled past it, it is crushed; let go, some of the stay is kept', () => {
    const s = ready('hold');
    const ev = play(s, 30, pull(3, TUNE.hold.pose));
    expect(kinds(ev)).toContain('mark');
    const kept = s.thing.stay;
    play(s, 20, free);
    expect(s.thing.stay).toBeGreaterThan(0);
    expect(s.thing.stay).toBeLessThan(kept);
    expect(kinds(play(s, 80, pull(3, TUNE.hold.pose)))).toContain('snap');
    expect(slips(play(ready('hold'), 60, pull(5)))).toEqual(['crush']);
  });
});

describe('order', () => {
  test('the half that is held is the line that bends: the wrong one says so, then slips; the right one gives its piece', () => {
    const s = ready('order');
    const left = play(s, 60, (n, g) => { g.input.side = -1; pull(2)(n, g); });
    expect(kinds(left).indexOf('notyet')).toBeLessThan(kinds(left).indexOf('slip'));
    expect(slips(left)).toEqual(['wrong']);
    play(s, 20, free);
    const right = play(s, 32, (n, g) => { g.input.side = 1; pull(2)(n, g); }).find((e) => e.type === 'line');
    expect(right).toMatchObject({ side: 1, left: 1 });
    expect(s.done).toBe(0);
    play(s, 10, free);
    expect(kinds(play(s, 40, (n, g) => { g.input.side = -1; pull(2)(n, g); }))).toContain('snap');
  });
  test('one stroke that goes on takes the lines one after another', () => {
    const s = createGame({ ...configFromLevel(LEVELS[0]!), things: thingsOf('c321') });
    for (let i = 0; i < ENTER_STEPS; i++) tick(s);
    const ev = play(s, 120, (n, g) => { g.input.grip = true; g.input.side = 1; g.input.raw = (n * 3) / 60; });
    expect(kinds(ev).filter((k) => k === 'line')).toHaveLength(2);
    expect(kinds(ev)).toContain('snap');
  });
  test('every level can be done by its ends: the next line is always the first or the last that is left', () => {
    for (const spec of LEVELS.flatMap((l) => l.things).filter((x) => x.rule === 'order')) {
      const t = newThing(spec);
      for (let at = nextLine(t); at >= 0; at = nextLine(t)) { expect([heldLine(t, -1), heldLine(t, 1)]).toContain(at); t.lines[at]!.done = true; }
    }
  });
});

describe('beat', () => {
  test('a push in the light gives, out of it the thing is stiff and then slips', () => {
    const s = ready('beat');
    expect(s.thing.lit).toBe(false);
    expect(slips(play(s, 30, pull(4)))).toEqual(['early']);
    play(s, 200, free);
    const wait = play(s, 400, (_, g) => { g.input.grip = true; g.input.raw = g.thing.lit ? 1 : 0.45; });
    expect(kinds(wait)).toContain('light');
    expect(kinds(wait)).toContain('snap');
    expect(slips(wait)).toEqual([]);
  });
  test('a finger that rests bent when the light has gone is given room for the next push', () => {
    const s = ready('beat');
    // it comes in just after a light, bent right down, and rests there
    play(s, 60 * 6, (_, g) => { g.input.grip = true; g.input.raw = g.thing.light > 0.8 || g.input.raw ? 1.05 : 0; });
    expect(s.done).toBe(0);
    expect(s.slips).toBe(0);
    expect(Math.abs(s.thing.drive)).toBeLessThan(0.6);
    // pushed on from there it gives; eased back first and pushed again, it gives as well
    for (const back of [1.05, 0.3]) { const at = s.done; play(s, 60 * 6, (_, g) => { g.input.raw = g.done > at ? 0 : g.thing.lit ? 1.6 - (1.05 - back) : back; }); expect(s.done).toBeGreaterThan(at); }
    expect(s.slips).toBe(0);
  });
  test('held still, the light passes and nothing happens', () => {
    const s = ready('beat');
    const ev = play(s, 60 * 6, pull(2, 0.7));
    expect(kinds(ev).filter((k) => k === 'light').length).toBeGreaterThan(1);
    expect(s.done).toBe(0);
    expect(s.slips).toBe(0);
  });
});

describe('to and fro', () => {
  test('short taps alone wear it through, a swing for each', () => {
    const s = ready('fro');
    const ev = play(s, 60 * 6, key((n) => n % 36 < 3));
    expect(ev.find((e) => e.type === 'snap')).toMatchObject({ clean: true });
    expect(ev.filter((e) => e.type === 'wear').slice(0, 4).map((e) => (e.type === 'wear' ? e.side : 0))).toEqual([1, -1, 1, -1]);
  });
  test('one way alone never wears it; there and back does, and it cannot slip', () => {
    const s = ready('fro');
    play(s, 200, pull(3));
    expect(s.thing.wear).toBe(1);
    const ev = play(s, 400, (n, g) => { g.input.grip = true; g.input.raw = Math.sin(n / 9) * 0.95; });
    expect(kinds(ev)).toContain('snap');
    expect(s.slips).toBe(0);
  });
  test('one key bends it to the side whose turn it is', () => {
    const s = ready('fro');
    const sides = play(s, 249, key((n) => n % 50 < 28)).flatMap((e) => (e.type === 'wear' ? [e.side] : []));
    expect(sides).toEqual([1, -1, 1, -1]);
    expect(s.done).toBe(1);
  });
});

describe('spring', () => {
  test('pushed right through it gives; let go under strain, or held there too long, it swings back', () => {
    expect(slips(play(ready('spring'), 60, pull(4)))).toEqual([]);
    const s = ready('spring');
    play(s, 30, pull(4, 0.95));
    expect(slips(play(s, 3, free))).toEqual(['swing']);
    expect(slips(play(ready('spring'), 200, pull(4, 1)))).toEqual(['swing']);
    const back = ready('spring');
    play(back, 20, pull(4, 0.95));
    expect(slips(play(back, 60, (_, g) => { g.input.raw = Math.max(0, g.input.raw - 0.05); }))).toEqual([]);
  });
});

describe('a table that forgives', () => {
  test(`after ${MERCY} slips a thing gives anyway; one slip more than the table bears ends it`, () => {
    const s = ready('gentle', 3, 4);
    const yank = (n: number, g: GameState) => { g.input.grip = n % 30 < 20; g.input.raw = n % 30 < 20 ? ((n % 30) + 1) * 0.15 : 0; };
    const ev = play(s, 60 * 20, yank);
    expect(ev.find((e) => e.type === 'snap')).toMatchObject({ clean: false });
    expect(s.status).toBe('lost');
    expect(s.slips).toBe(5);
    expect(outcomeOf(s)).toMatchObject({ won: false, stars: 0, xp: 0, cause: 'crumbs' });
  });
  test('the first level is won by a child who only pulls, slow or quick, and never learns a rule', () => {
    for (const speed of [0.7, 1.5, 3, 7]) {
      const s = createGame(configFromLevel(levelById('u1-1')!));
      play(s, 60 * 120, (n, g) => { const k = n % 160; g.input.grip = k < 130; g.input.raw = k < 130 ? Math.min(1.6, (k * speed) / 60) : 0; g.input.side = 1; });
      expect(s.status).toBe('won');
    }
  });
  test('the same input plays the same game', () => {
    const run = () => { const s = createGame(configFromLevel(levelById('u1-1')!)); const m = newMind(); play(s, 3000, () => botMove(s, m)); return JSON.stringify(s); };
    expect(run()).toBe(run());
  });
});

describe('the levels', () => {
  test('eight to a unit, each with a title and three to nine things; the last with a giant, and no two of a unit alike', () => {
    for (const unit of new Set(LEVELS.map((l) => l.unit))) {
      const of = LEVELS.filter((l) => l.unit === unit);
      expect(of.map((l) => l.index)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(new Set(of.map((l) => JSON.stringify(l.things))).size).toBe(8);
      expect(of.map((l) => !!l.boss)).toEqual([false, false, false, false, false, false, false, true]);
      expect(of[7]!.things.some((x) => x.big)).toBe(true);
      // a friend who asks, and guests that change from one level to the next
      for (let i = 1; i < 8; i++) { expect(of[i]!.who[0]).toBe(of[0]!.who[0]); expect(of[i]!.who[1]).not.toBe(of[i - 1]!.who[1]); expect(of[i]!.who[1]).not.toBe(of[i]!.who[0]); }
    }
    for (const l of LEVELS) { expect(l.title.ro && l.title.en).toBeTruthy(); expect(l.things.length).toBeGreaterThanOrEqual(3); expect(l.things.length).toBeLessThanOrEqual(9); expect(l.streak).toBeLessThanOrEqual(l.things.length); }
  });
  test('a new rule comes with a tip, and alone among rules that are known', () => {
    const known = new Set<Rule>();
    for (const l of LEVELS) { const now = [...new Set(l.things.map((x) => x.rule))].filter((r) => !known.has(r)); expect(now.length).toBeLessThanOrEqual(1); if (now.length) expect(l.tip, l.id).toBeTruthy(); now.forEach((r) => known.add(r)); }
  });
  test('only what is eaten counts as eaten', () => {
    for (const id of ['u1-1', 'u2-1', 'u4-5']) {
      const s = createGame(configFromLevel(levelById(id)!)); const m = newMind();
      play(s, 60 * 90, () => botMove(s, m));
      expect(outcomeOf(s).foodEaten).toBe(s.cfg.things.filter((x) => FOOD.has(x.kind)).length);
    }
  });
});
