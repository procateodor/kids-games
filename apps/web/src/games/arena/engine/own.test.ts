import { describe, expect, it } from 'vitest';
import { bestMove } from './bot';
import { ANIMAL_IDS, CROWD, FLOWERS, LOG_SPOTS, OWNS } from './data';
import { canUse, chanceOf, choose, createGame, endsBy, nudgeOf, tick, whyNot } from './game';
import { LEVELS } from './levels';
import { EMPTY_SAVE, cornerOf } from './save';
import { adventureStars } from './scoring';
import { carelessPicker, keeperPicker, playMatch, spend, type Picker } from './sim';
import type { Action, Corner, GameConfig, GameState, MoveId, Stats } from './types';

const look = { animal: 0, palette: 0, pattern: 0, hat: 0, gear: [-1, -1, -1, -1, -1, -1] };
const corner = (n: number, animal = 0): Corner => ({ stats: [n, n, n, n, n, n] as unknown as Stats, look: { ...look, animal } });
function match(over: Partial<GameConfig> = {}, animal = 0): GameState {
  const s = createGame({
    mode: 'adventure', levelId: 'u2-3', seed: 7, stage: 11, league: 2, match: 3, boss: false,
    player: corner(6, animal), rival: { ...corner(5), personality: 'careful', wit: 0, sig: -1 },
    moves: ['fwd', 'back', 'hop', 'tap', 'push', 'shove', 'brace', 'cheer', 'rest'], par: 14, limit: 42, support: 0, pace: { act: 1, think: 1, end: 1 }, own: 0, ...over,
  });
  s.turn = 0; s.phase = 'choose'; s.side[0].pos = 3; s.side[1].pos = 4;
  return s;
}
/** The child's move, and whether it works: the dice are turned to the first seed that gives what is asked for. */
function make(s: GameState, move: MoveId, ok = true): Action {
  s.turn = 0; s.phase = 'choose'; s.pick = null; s.status = 'playing'; s.side[0].breath = s.side[0].maxBreath;
  const now = JSON.stringify(s);
  for (let seed = 1; seed < 400; seed++) {
    Object.assign(s, JSON.parse(now), { rng: seed });
    expect(choose(s, move)).toBe(true);
    tick(s);
    if (s.last.ok === ok) return { ...s.last };
  }
  throw new Error(`${move} never ${ok ? 'lands' : 'misses'}`);
}
const beside = (s: GameState): void => { s.side[0].pos = 3; s.side[1].pos = 4; s.side[1].balance = s.side[1].maxBalance; s.side[1].braced = false; s.out = null; };

describe('the three flowers', () => {
  it('a nudge that lands opens one, the big shove two; a miss or another move opens none and closes none', () => {
    const s = match();
    make(s, 'tap'); expect(s.flowers).toBe(1);
    beside(s); make(s, 'push', false); expect(s.flowers).toBe(1);
    beside(s); make(s, 'rest'); expect(s.flowers).toBe(1);
    beside(s); make(s, 'shove'); expect(s.flowers).toBe(3);
    // (and never more than the three)
    beside(s); make(s, 'shove'); expect(s.flowers).toBe(FLOWERS);
  });

  it('the own move is there only with all three, is told once, takes them, and is never the rival’s', () => {
    const s = match({ own: 1 });
    expect(canUse(s, 0, 'own')).toBe(false);
    expect(whyNot(s, 0, 'own')).toBe('none');
    const events = make(s, 'shove');
    expect(events.ok).toBe(true);
    expect(s.flowers).toBe(3);
    expect(canUse(s, 1, 'own')).toBe(false);
    beside(s);
    expect(canUse(s, 0, 'own')).toBe(true);
    make(s, 'own');
    expect(s.flowers).toBe(0);
    expect(canUse(s, 0, 'own')).toBe(false);
  });

  it('says that it is ready in the very step in which the third flower opens, and not again', () => {
    const s = match({ own: 2 });
    let told = 0;
    for (let seed = 1; seed < 99 && s.flowers < 3; seed++) { s.rng = seed; s.turn = 0; s.phase = 'choose'; beside(s); choose(s, 'tap'); told += tick(s).filter((e) => e.type === 'ready').length; }
    expect(told).toBe(1);
    s.turn = 0; s.phase = 'choose'; beside(s); s.side[0].breath = 9; choose(s, 'tap');
    expect(tick(s).some((e) => e.type === 'ready')).toBe(false);
  });

  it('is not met before the first champion, starts there with two flowers open, and with none after that', () => {
    expect(LEVELS.map((l) => l.own)).toEqual(LEVELS.map((_, i) => (i < 7 ? undefined : i === 7 ? 2 : 0)));
    const s = match({ own: undefined });
    make(s, 'shove');
    expect(s.flowers).toBe(0);
    s.flowers = 3;
    expect(canUse(s, 0, 'own')).toBe(false);
  });
});

describe('the twelve own moves', () => {
  it('each is sure, sends the rival two spots back, and does just what its key says before it is made', () => {
    expect(OWNS).toHaveLength(ANIMAL_IDS.length);
    OWNS.forEach((m, animal) => {
      const s = match({ own: 3 }, animal);
      expect(chanceOf(s, 0, 'own')).toBe(100);
      const says = nudgeOf(s, 0, 'own');
      expect(says.shift).toBe(2);
      const [b, breath] = [s.side[1].balance, s.side[1].breath];
      make(s, 'own');
      expect([s.side[1].pos, b - s.side[1].balance, breath - s.side[1].breath], ANIMAL_IDS[animal]).toEqual([6, says.force, Math.min(breath, says.oof)]);
      // as far as it says it reaches, and no farther
      const far = match({ own: 3 }, animal);
      far.side[1].pos = 3 + m.range[1];
      expect(canUse(far, 0, 'own')).toBe(true);
      far.side[1].pos++;
      expect(whyNot(far, 0, 'own')).toBe('far');
    });
  });

  it('after a cheer that worked it sends the rival one spot farther, and a braced rival still one spot less', () => {
    const s = match({ own: 3 });
    make(s, 'cheer');
    expect(s.side[0].pumped).toBe(true);
    beside(s);
    expect(nudgeOf(s, 0, 'own').shift).toBe(3);
    s.side[1].braced = true;
    expect(nudgeOf(s, 0, 'own').shift).toBe(2);
    s.side[1].braced = false;
    make(s, 'own');
    expect(s.side[1].pos).toBe(7);
  });

  it('with the medal lying ready a cheer always works and steadies the champion, and the own move it lifts leaves one flower open', () => {
    const s = match({ own: 2 });
    expect(chanceOf(s, 0, 'cheer')).toBeLessThan(100);
    s.flowers = FLOWERS;
    expect(chanceOf(s, 0, 'cheer')).toBe(100);
    expect(chanceOf(s, 1, 'cheer')).toBeLessThan(100);
    const now = JSON.stringify(s);
    for (let seed = 1; seed < 60; seed++) { Object.assign(s, JSON.parse(now), { rng: seed }); choose(s, 'cheer'); tick(s); expect(s.last.ok).toBe(true); }
    Object.assign(s, JSON.parse(now)); s.side[0].balance = Math.ceil(s.side[0].maxBalance / 2);
    const had = s.side[0].balance;
    expect(make(s, 'cheer').gain).toBe(Math.round(s.side[0].maxBalance * CROWD));
    expect(s.side[0].balance).toBe(had + s.last.gain);
    expect(s.flowers).toBe(FLOWERS);
    beside(s); make(s, 'own');
    expect(s.flowers).toBe(1);
    // (without the cheer none stays)
    const plain = match({ own: 3 }); make(plain, 'own');
    expect(plain.flowers).toBe(0);
  });

  it('the rival waits about half a second longer after the third flower, and only then', () => {
    const waits = (flowers: number) => {
      const s = match({ own: 0, pace: { act: 1, think: 30, end: 1 } });
      s.flowers = flowers;
      make(s, 'tap');
      let n = 0;
      while (s.last.who === 0 && n < 300) { tick(s); n++; }
      return n;
    };
    expect(waits(2) - waits(0)).toBeGreaterThanOrEqual(28);
    expect(waits(2) - waits(0)).toBeLessThanOrEqual(40);
    expect(waits(3)).toBe(waits(0));
  });

  it('near the end of the log the key says that it ends the match, and it does', () => {
    const s = match({ own: 3 });
    s.side[0].pos = LOG_SPOTS - 3; s.side[1].pos = LOG_SPOTS - 2;
    expect(endsBy(s, 0, 'own')).toBe('pond');
    make(s, 'own');
    expect(s.out).toMatchObject({ who: 1, cause: 'pond' });
  });

  it('the hedgehog stays curled up after its roll; the others do not', () => {
    ANIMAL_IDS.forEach((id, animal) => {
      const s = match({ own: 3 }, animal);
      make(s, 'own');
      expect(s.side[0].braced, id).toBe(id === 'hedgehog');
    });
  });
});

it('makes no part of the road harder: over a league, a child who uses it as it comes, one who keeps it and a sharp one win at least as often as without it', () => {
  let save = { ...EMPTY_SAVE, made: true };
  save = spend({ ...save, points: 0 } as typeof save);
  const road = LEVELS.filter((l) => l.unit === 2);
  const play = (pick: (k: number) => Picker, own: boolean): [number, number] => {
    let won = 0; let stars = 0;
    for (const level of road) for (let k = 0; k < 12; k++) {
      const s = playMatch(own ? level : { ...level, own: undefined }, save, level.stage * 131 + k * 977, pick(k), 3);
      won += +(s.status === 'won'); stars += adventureStars(s);
    }
    return [won, stars];
  };
  for (const pick of [(k: number) => carelessPicker(k), () => keeperPicker, () => bestMove]) {
    const [a, b] = [play(pick, false), play(pick, true)];
    expect(b[0]).toBeGreaterThanOrEqual(a[0]);
    expect(b[1]).toBeGreaterThan(a[1]);
  }
  expect(cornerOf(save).look.animal).toBe(0);
});
