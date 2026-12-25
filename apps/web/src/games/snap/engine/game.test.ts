import { botMove, newMind, type Hand } from './bot';
import { AFTER_STEPS, ENTER_STEPS, FREE, MERCY, POINTS, TUNE, WAVE, configFromLevel, createGame, heldLine, newThing, nextLine, offered, tick } from './game';
import { applyBoosts, configForEndless } from './endless';
import { LEVELS, levelById, thingsOf } from './levels';
import { STRINGS } from '../strings';
import { adventureStars, outcomeOf } from './scoring';
import { FOOD, RULES, type GameEvent, type GameState, type Rule, type ThingSpec, type Way } from './types';

const HANDS: readonly Hand[] = ['drag', 'stick', 'key'];
const KIND: Record<Rule, ThingSpec> = {
  plain: { kind: 'grisina', rule: 'plain' }, brisk: { kind: 'creanga', rule: 'brisk' }, gentle: { kind: 'turture', rule: 'gentle' },
  hold: { kind: 'ciocolata', rule: 'hold' }, order: { kind: 'ciocolata', rule: 'order', lines: [2, 1] }, beat: { kind: 'turture', rule: 'beat' },
  fro: { kind: 'verde', rule: 'fro' }, spring: { kind: 'nuia', rule: 'spring' }, pile: { kind: 'creanga', rule: 'pile' }, heave: { kind: 'morcov', rule: 'heave' },
};
/** A game with things of one rule, its first thing ready to be bent. */
function ready(rule: Rule, n = 2, crumbs = 5, way: Way = 0): GameState {
  const s = createGame({ ...configFromLevel(LEVELS[0]!), things: Array.from({ length: n }, () => ({ ...KIND[rule], way })), crumbs, ease: 1, par: { streak: 1, slips: 0 } });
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
    // only what is eaten counts as eaten: no wood, no ice
    expect(outcomeOf(s).foodEaten).toBe(s.cfg.things.filter((x) => FOOD.has(x.kind)).length);
  });
  const ways: readonly (readonly [Rule, Way])[] = [...RULES.map((r) => [r, 0] as const), ['hold', 1], ['beat', 1], ['beat', 2]];
  test.each(ways.flatMap(([r, w]) => HANDS.map((h) => [r, w, h] as const)))('the rule %s (way %s), %s: three in a row, clean', (rule, way, hand) => {
    const s = ready(rule, 3, 5, way);
    const m = newMind();
    play(s, 60 * 60, () => botMove(s, m, hand));
    // (every line of the ordered ones counts)
    expect(s).toMatchObject({ status: 'won', slips: 0, maxStreak: rule === 'order' ? 6 : 3 });
  });
});

describe('the hand between two moments', () => {
  test.each([[0, 1], [1, 0.85], [2, 0.78]] as const)('one press begun anywhere in the firefly’s light gives, its last moment too (way %s, ease %s)', (way, ease) => {
    const fresh = () => { const s = ready('beat', 2, 5, way); s.cfg = { ...s.cfg, ease }; return s; };
    const probe = fresh(); const lit: number[] = [];
    play(probe, 700, (n) => { if (n && probe.thing.lit) lit.push(n - 1); });
    const on = lit[0]!; const off = lit.findIndex((n, k) => lit[k + 1] !== n + 1);
    expect(off).toBeGreaterThan(20);
    for (let at = on + 1; at <= on + off; at++) {
      const ev = play(fresh(), at + 40, key((n) => n >= at && n < at + 5));
      expect([at - on, kinds(ev).includes('snap'), slips(ev)]).toEqual([at - on, true, []]);
    }
    // (well after it, it is too soon for the next)
    expect(slips(play(fresh(), on + off + 60, key((n) => n >= on + off + 5 && n < on + off + 10)))).toEqual(['early']);
  });

  test.each(['gentle', 'hold', 'spring', 'brisk'] as const)('a finger that never leaves the glass: brought back up after a rest, it has not bent the next thing (%s)', (rule) => {
    for (let rest = 0; rest <= 120; rest += 10) {
      const s = ready('plain', 2); s.cfg = { ...s.cfg, things: [KIND.plain, KIND[rule]] };
      play(s, 40, pull(3, 1.2));
      expect(s.done).toBe(1);
      play(s, rest, () => {});
      // up again within a third of a second, and a moment there
      const ev = play(s, 60, (n) => { s.input.grip = true; s.input.raw = Math.max(0, 1.2 * (1 - n / 20)); });
      expect([rest, s.done, slips(ev), Math.abs(s.thing.drive) < 0.05]).toEqual([rest, 1, [], true]);
    }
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
    // (the one before was not at the first go, so this is the first in a row)
    expect(up).toMatchObject({ side: -1, clean: true, first: true, streak: 1, points: POINTS.clean });
    play(s, AFTER_STEPS + ENTER_STEPS + 4, free);
    expect(play(s, 40, pull(2)).find((e) => e.type === 'snap')).toMatchObject({ streak: 2, points: POINTS.clean + POINTS.streak });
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
  test('with the key: up to the mark and let go, it stays there and gives; a key that stays down crushes it', () => {
    const s = ready('hold');
    expect(kinds(play(s, 60 * 3, (_, g) => { g.input.push = Math.abs(g.thing.drive) < TUNE.hold.pose && g.thing.stay < 0.4 ? 1 : 0; }))).toContain('snap');
    expect(slips(play(ready('hold'), 60 * 3, key(() => true)))).toContain('crush');
  });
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

describe('a mark that wanders', () => {
  test('followed, it gives; a pull that stays where it was falls out of it and comes back into it, without a slip', () => {
    const s = ready('hold', 2, 5, 1);
    play(s, 200, (_, g) => { g.input.grip = true; g.input.raw = g.done ? 0 : g.thing.mark; });
    expect(s).toMatchObject({ done: 1, slips: 0 });
    const still = ready('hold', 1, 5, 1);
    const ev = play(still, 60 * 8, pull(2, 0.6));
    expect(kinds(ev)).toContain('snap');
    expect(still.slips).toBe(0);
  });
});

test('a mark that wanders is reached sooner by going along with it than by waiting in the middle, and neither slips', () => {
  const until = (raw: (g: GameState) => number) => { const s = ready('hold', 2, 5, 1); let n = 0; for (; n < 60 * 9 && s.phase === 'work'; n++) { s.input.grip = true; s.input.raw = raw(s); tick(s); } expect(s).toMatchObject({ slips: 0, done: 1 }); return n; };
  const along = until((g) => g.thing.mark);
  expect(until(() => TUNE.wander.pose)).toBeGreaterThan(along * 1.3);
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
  test('two rules in one good: each line asks for its own, and the sign is the next line’s', () => {
    const s = createGame({ ...configFromLevel(LEVELS[0]!), things: thingsOf('l1~2!') });
    for (let i = 0; i < ENTER_STEPS; i++) tick(s);
    expect(s.thing.rule).toBe('gentle');
    // yanked, the first crumbles; eased, its piece comes off, and the second wants it quick
    expect(slips(play(s, 20, (n, g) => { g.input.side = -1; pull(8)(n, g); }))).toEqual(['crumble']);
    play(s, 20, free);
    expect(kinds(play(s, 110, (n, g) => { g.input.side = -1; if (g.thing.lines[0]!.done) free(n, g); else pull(0.9)(n, g); }))).toContain('line');
    expect(s.thing.rule).toBe('brisk');
    expect(slips(play(s, 100, (n, g) => { g.input.side = 1; pull(0.9, 1.1)(n, g); }))).toEqual(['fray']);
  });
  test('every level can be done by its ends: the next line is always the first or the last that is left', () => {
    for (const spec of LEVELS.flatMap((l) => l.things).filter((x) => x.rule === 'order')) {
      const t = newThing(spec);
      for (let at = nextLine(t); at >= 0; at = nextLine(t)) { expect([heldLine(t, -1), heldLine(t, 1)]).toContain(at); t.lines[at]!.done = true; }
    }
  });
});

describe('one stroke is one try', () => {
  /** A game with one thing from a level's row, ready to be bent. */
  const with1 = (row: string) => { const s = createGame({ ...configFromLevel(LEVELS[0]!), things: thingsOf(row), ease: 0.9 }); for (let i = 0; i < ENTER_STEPS; i++) tick(s); return s; };
  test('a yank that runs on after the slip is not a second slip; turned back and eased down again, it gives', () => {
    const s = ready('gentle');
    expect(slips(play(s, 90, pull(6, 2.6)))).toEqual(['crumble']);
    // back up to where it was taken, without letting go: that bends nothing the other way
    const back = play(s, 40, (_, g) => { g.input.raw = Math.max(0, g.input.raw - 0.1); expect(g.thing.drive).toBeGreaterThan(-0.05); });
    expect(slips(back)).toEqual([]);
    expect(play(s, 130, (n, g) => { g.input.raw = (n * 0.85) / 60; }).find((e) => e.type === 'snap')).toMatchObject({ clean: false });
    expect(s.slips).toBe(1);
  });
  test.each(['d2~1!', 'd2_1!', 'd2*1!', 'd2^1!'])('%s: the quick stroke that took the first line spoils nothing of the second, with a finger or the key', (row) => {
    for (const hand of ['finger', 'key'] as const) {
      const s = with1(row); s.input.side = 1;
      // it goes on for a third of a second after the line gave, and then back, or lets go
      let after = 0;
      const ev = play(s, 90, (n, g) => {
        if (g.thing.lines[1]!.done) after++;
        if (hand === 'finger') { g.input.grip = true; g.input.raw = after < 20 ? n * 0.08 : Math.max(0, g.input.raw - 0.08); } else { g.input.side = 0; g.input.push = after < 20 ? 1 : 0; }
      });
      expect(kinds(ev)).toContain('line');
      expect(slips(ev)).toEqual([]);
    }
  });
  test('what slipped is more patient the next time', () => {
    const s = ready('gentle', 2, 5);
    const v = TUNE.gentle.pace * 1.55;
    expect(slips(play(s, 60, pull(v)))).toEqual(['crumble']);
    play(s, 60, free);
    expect(slips(play(s, 60, pull(v)))).toEqual([]);
  });
});

describe('beat', () => {
  test('one press is one whole push: in the light it gives, out of it, held or not, it slips; the firefly that turns back begins on its way', () => {
    const s = ready('beat');
    const press = (from: number) => (n: number, g: GameState) => { g.input.push = n >= from && n < from + 4 ? 1 : 0; };
    expect(slips(play(s, 30, press(0)))).toEqual(['early']);
    let at = -1;
    // (seen, and pressed a third of a second later)
    const ev = play(s, 400, (n, g) => { if (g.thing.lit && at < 0) at = n; g.input.push = at >= 0 && n >= at + 20 && n < at + 24 ? 1 : 0; });
    expect(kinds(ev)).toContain('snap');
    expect(slips(ev)).toEqual([]);
    const turn = ready('beat', 2, 5, 1);
    tick(turn);
    expect(turn.thing.lit).toBe(false);
    expect(turn.thing.light).toBeLessThan(-1);
  });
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

describe('a bundle', () => {
  test('one long pull breaks it stick by stick, at the first go; let go half way, what broke stays broken and nothing slips', () => {
    const s = ready('pile', 2);
    const ev = play(s, 60, pull(2.4));
    expect(kinds(ev).filter((k) => k === 'wear')).toHaveLength(TUNE.pile.times - 1);
    expect(ev.find((e) => e.type === 'snap')).toMatchObject({ clean: true, first: true });
    const half = ready('pile', 2);
    play(half, 40, pull(2, 0.7)); const broke = half.thing.wear;
    expect(broke).toBeGreaterThan(0);
    play(half, 30, free);
    expect(half.thing.wear).toBe(broke);
    expect(play(half, 60, pull(2.4)).find((e) => e.type === 'snap')).toMatchObject({ clean: true, first: false });
  });
  test('however wildly it is pulled, its cracks are heard one after another', () => {
    const s = ready('pile', 2);
    const at: number[] = [];
    play(s, 60, (n, g) => { pull(40)(n, g); if (n && g.thing.wear > at.length) at.push(n); });
    at.slice(1).forEach((n, i) => expect(n - at[i]!).toBeGreaterThanOrEqual(TUNE.pile.apart));
  });
  test('taps alone break it too', () => { expect(kinds(play(ready('pile', 2), 60 * 6, key((n) => n % 16 < 4)))).toContain('snap'); });
});

describe('a friend at the other end', () => {
  test('pulled along with it, two pulls do; held on to all the time, three; neither can slip', () => {
    const along = ready('heave', 2);
    const a = play(along, 60 * 6, (_, g) => { g.input.grip = true; g.input.raw = g.phase === 'work' && g.thing.wind > 0 ? 1.1 : 0; });
    const still = ready('heave', 2);
    const b = play(still, 60 * 3, pull(1.5, 1.1));
    // (the child is not yet there at the first)
    expect(a.find((e) => e.type === 'snap')).toMatchObject({ first: true, clean: true });
    expect(b.filter((e) => e.type === 'wear').map((e) => e.n)).toContain(2);
    expect(slips([...a, ...b])).toEqual([]);
    expect(still.done + (b.some((e) => e.type === 'wear') ? 1 : 0)).toBeGreaterThan(0);
    // the friend alone does nothing
    expect(kinds(play(ready('heave', 2), 60 * 5, free))).not.toContain('wear');
  });
});

describe('the lines of the new tables', () => {
  const table = (row: string) => { const s = createGame({ ...configFromLevel(LEVELS[0]!), things: thingsOf(row), crumbs: 5, ease: 1 }); play(s, ENTER_STEPS, free); return s; };
  const one = (side: -1 | 1) => (n: number, s: GameState) => { pull(2.2)(n, s); s.input.side = side; };
  test('without dots the child takes whichever end it likes', () => {
    for (const side of [-1, 1] as const) {
      const s = table('c111 s');
      const ev = play(s, 60, one(side));
      expect(ev.find((e) => e.type === 'line')).toMatchObject({ side });
      expect(slips(ev)).toEqual([]); expect(kinds(ev)).not.toContain('notyet');
    }
  });
  test('pieces are as long as they are written, and the one a friend asks for is never as long as the one at the other end', () => {
    const at = newThing(thingsOf('u12/132')[0]!).lines.map((l) => l.at);
    expect(at[0]).toBeCloseTo(-2 / 3); expect(at[1]).toBeCloseTo(1 / 3);
    for (const x of LEVELS.flatMap((l) => l.things).filter((q) => q.sizes)) {
      const { sizes, lines } = x;
      expect(sizes).toHaveLength(lines!.length + 1);
      let a = 0; let b = sizes!.length;
      for (let n = 1; n < lines!.length; n++) {
        const line = lines!.indexOf(n) + 1;
        expect(sizes![a]).not.toBe(sizes![b - 1]);
        if (line === a + 1) a++; else { expect(line).toBe(b - 1); b--; }
      }
    }
  });
  test('dots to remember are gone while it is bent, there again when it is let be, and at once after the wrong end', () => {
    const s = table("c231' s");
    expect(s.thing.veiled).toBe(false);
    play(s, 20, one(1));
    expect(s.thing.veiled).toBe(true);
    play(s, 70, free);
    expect(s.thing.veiled).toBe(false);
    play(s, 20, one(-1));
    expect(s.thing).toMatchObject({ told: true, veiled: false });
  });
  test('a table for the joy of it cannot be lost: nothing on it slips, however it is pulled', () => {
    for (const l of LEVELS.filter((q) => q.crumbs === FREE)) {
      const s = createGame(configFromLevel(l));
      play(s, 60 * 90, (n, g) => { const k = n % 50; g.input.take = k ? -1 : 0; g.input.grip = k < 34; g.input.side = n % 100 < 50 ? 1 : -1; g.input.raw = k < 34 ? Math.min(1.6, k * 0.1) * (n % 100 < 50 ? 1 : -1) : 0; });
      expect(s).toMatchObject({ status: 'won', slips: 0 });
    }
  });
});

test('what is told of as the first go: not let go half way, not turned back; one light may pass', () => {
  const s = ready('plain', 3);
  play(s, 20, pull(2, 0.7)); play(s, 30, free);
  expect(s.thing.first).toBe(false);
  const b = ready('beat', 2);
  let past = 0; let was = false;
  play(b, 60 * 7, (_, g) => { if (was && !g.thing.lit) past++; was = g.thing.lit; if (past === 1) expect(g.thing.first).toBe(true); });
  expect(past).toBeGreaterThan(1);
  expect(b.thing.first).toBe(false);
});

test('from one thing to the next it is well under a second', () => {
  expect((AFTER_STEPS + ENTER_STEPS) / 60).toBeGreaterThan(0.45);
  expect((AFTER_STEPS + ENTER_STEPS) / 60).toBeLessThan(0.62);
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

describe('several to choose from', () => {
  const choose = () => { const s = createGame({ ...configFromLevel(LEVELS[0]!), pick: 3, things: thingsOf('g i s b') }); expect(s.phase).toBe('pick'); return s; };
  const kind = (s: GameState) => s.thing.spec.kind;
  test('the one that is touched comes; the rest stay for the next choice, and the last one comes by itself', () => {
    const s = choose();
    expect(offered(s)).toEqual([0, 1, 2]);
    s.input.take = 2;
    // (a level that starts with a choice says so first)
    expect(kinds([...tick(s)])).toEqual(['pick', 'picked', 'enter']);
    s.input.take = -1;
    expect(kind(s)).toBe('covrig');
    expect(offered(s)).toEqual([0, 1, 3]);
    const m = newMind();
    play(s, 60 * 40, () => botMove(s, m));
    expect(s).toMatchObject({ status: 'won', done: 4, left: [] });
  });
  test('the arrows go from one to the next and a push takes it; a key still down from before chooses nothing', () => {
    const s = choose();
    const press = (side: -1 | 0 | 1) => { s.input.push = 1; s.input.side = side; const ev = [...tick(s)]; return ev; };
    expect(press(0)).toEqual([{ type: 'pick', n: 3 }]);
    expect(press(0)).toEqual([]);
    const up = () => { s.input.push = 0; s.input.side = 0; tick(s); };
    up(); expect(press(-1)).toEqual([{ type: 'eye', at: 2 }]);
    expect(press(-1)).toEqual([]);
    up(); expect(press(1)).toEqual([{ type: 'eye', at: 0 }]);
    up(); press(0);
    expect(s.phase).toBe('enter');
    expect(kind(s)).toBe('grisina');
  });
  test('what a friend wishes for is the hardest that lies there, and brings a little more', () => {
    for (let seed = 1; seed < 9; seed++) {
      const s = createGame({ ...configFromLevel(LEVELS[0]!, seed), pick: 3, things: thingsOf('g i s b') });
      expect([-1, 1]).toContain(s.wish);
      if (s.wish < 0) continue;
      s.input.take = 1; tick(s);
      expect(s.score).toBe(POINTS.wish);
    }
  });
});

describe('endless', () => {
  test.each(['calm', 'classic', 'turbo'] as const)('%s: a good hand goes from table to table, with more to choose from', (difficulty) => {
    const s = createGame(configForEndless(difficulty, 7));
    const m = newMind();
    const ev = play(s, 60 * 150, () => botMove(s, m));
    expect(s.status).toBe('playing');
    expect(kinds(ev).filter((k) => k === 'wave').length).toBeGreaterThan(3);
    expect(kinds(ev)).toContain('pick');
    expect(s.done).toBeGreaterThan(WAVE * 4);
    expect(outcomeOf(s, 1)).toMatchObject({ mode: 'endless', difficulty, newBest: true, foodEaten: s.eaten });
  });
  /** Each thing pulled as nobody should: every order whose rule can be broken is spoiled. */
  const rough = (s: GameState, steps = 60 * 120) => play(s, steps, (n, g) => { const k = n % 40; g.input.take = 0; g.input.grip = k < 26; g.input.side = k < 26 ? 1 : 0; g.input.raw = k < 26 ? k * 0.15 : 0; });
  test('three spoiled orders end it; where it is calm, a first slip can be put right; what was bought forgives one', () => {
    const s = createGame(configForEndless('classic', 3));
    const ev = rough(s);
    expect(s.status).toBe('lost');
    expect(ev.filter((e) => e.type === 'slip' && e.spoiled)).toHaveLength(3);
    const calm = createGame(configForEndless('calm', 3));
    expect(rough(calm).find((e) => e.type === 'slip')).toMatchObject({ spoiled: false });
    const more = createGame(configForEndless('classic', 3));
    applyBoosts(more, ['chance', 'slow']);
    expect(more).toMatchObject({ spare: 1, patient: 10 });
    expect(rough(more, 60 * 300).filter((e) => e.type === 'slip' && e.spoiled)).toHaveLength(4);
    expect(outcomeOf(s, s.score)).toMatchObject({ won: false, newBest: false, cause: 'crumbs' });
  });
  test('where it is calm, an order may be tried again for as many tables as the card says', () => {
    expect(STRINGS.en.difficulty.calm.about).toContain('three tables');
    expect(STRINGS.ro.difficulty.calm.about).toContain('trei mese');
    for (const wave of [1, 3, 4]) {
      const s = ready('gentle');
      s.cfg = { ...s.cfg, mode: 'endless', mercy: 2, things: configForEndless('calm', 3).things }; s.wave = wave;
      expect(play(s, 30, pull(8)).find((e) => e.type === 'slip')).toMatchObject({ spoiled: wave > 3 });
    }
  });
  test('there are tables for hours: only spoiled orders end a run', () => {
    // (the robot does a table in some seventeen seconds)
    expect((configForEndless('classic', 1).tables.length * 17) / 3600).toBeGreaterThan(2);
  });
  test('the same seed lays the same tables', () => {
    expect(configForEndless('calm', 5)).toEqual(configForEndless('calm', 5));
    expect(configForEndless('calm', 5).things).not.toEqual(configForEndless('calm', 6).things);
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
    for (const l of LEVELS) { expect(l.title.ro && l.title.en).toBeTruthy(); expect(l.things.length).toBeGreaterThanOrEqual(3); expect(l.things.length).toBeLessThanOrEqual(10); expect(l.streak).toBeLessThanOrEqual(l.things.reduce((n, x) => n + (x.lines?.length ?? 1), 0)); }
  });
  test('what is new (a rule, a turn of one, two rules in one good, a choice) comes with a tip, and one new thing at a time', () => {
    const known = new Set<string>();
    for (const l of LEVELS) {
      const met = l.things.flatMap((x) => [...(x.lines ? ['order'] : []), ...(x.sizes ? ['sizes'] : []), ...(x.veil ? ['veil'] : []), ...(x.lines && new Set(x.lines).size < x.lines.length ? ['any'] : []), ...newThing(x).lines.map((q) => `${q.rule}${q.way}`), ...(x.each ? ['each'] : [])]);
      const now = [...new Set([...met, ...(l.pick > 1 ? [`pick${l.pick}`] : [])])].filter((r) => !known.has(r) && r !== 'plain0');
      expect(now.length, `${l.id} ${now.join()}`).toBeLessThanOrEqual(1);
      if (now.length) expect(l.tip, l.id).toBeTruthy();
      now.forEach((r) => known.add(r));
    }
  });
  test('sixty-four of them, and the slope goes one way: later units have fewer crumbs to spare and less patient rules', () => {
    expect(LEVELS).toHaveLength(64);
    // (a table where no slip is counted is a rest on the way, not a step of it)
    const mean = (unit: number, f: (l: (typeof LEVELS)[number]) => number) => { const of = LEVELS.filter((l) => l.unit === unit && l.crumbs < FREE); return of.reduce((n, l) => n + f(l), 0) / of.length; };
    for (let unit = 2; unit <= 8; unit++) { expect(mean(unit, (l) => l.ease)).toBeLessThan(mean(unit - 1, (l) => l.ease)); expect(mean(unit, (l) => l.crumbs)).toBeLessThanOrEqual(mean(unit - 1, (l) => l.crumbs)); }
  });
});
