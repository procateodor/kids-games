import { describe, expect, it } from 'vitest';
import { BOOST_PRICES } from '@/platform/gamification/constants';
import { SHARP, SMALL, botMove } from './bot';
import { CARROTS, ENDLESS, OOPS, configForEndless, configFromLevel, hasFriends, parScore } from './config';
import { RISE_STEPS,
  BOOSTS, BOOST_STEPS, BREATH_STEPS, DOWN_STEPS, FENCE, GIGGLE_STEPS, MAX_COMBO, MORE_SEC, POINTS, POWER_STEPS, SCARE_STEPS, STAY, STEP_MS, WAIT_STEPS, applyBoosts, capNow,
  PARADE_EVERY, nextDoor, paradePath,
  createGame, eased, gapNow, goalReached, holeForKey, isGift, isMole, keyOf, moveCursor, multiplier, stayNow, tapAt, tapCursor, tick, timeLeft, totalSteps,
} from './game';
import { LEVELS } from './levels';
import { adventureStars, barProgress, endlessStars, enoughScore, fewMistakes, goalProgress, outcomeOf, xpFor } from './scoring';
import { SWEEP_STEPS, buildScript, pickKind, scriptWorth } from './script';
import type { GameConfig, GameEvent, GameState, Goal, Kind, Plan } from './types';

const PLAN: Plan = { sec: 30, gap: [2, 2], stay: [2, 2], tell: 0.5, cap: 3, atOnce: 1, mix: { mole: 1 }, first: [], gifts: [], rows: 0, ease: 0 };
const TELL = 30;
const UP = 120;

/** A quiet 3 by 3 garden for the rules: nothing comes by itself, so a test puts in what it needs. */
function garden(goal: Goal = { kind: 'count', n: 3 }, over: Partial<GameConfig> = {}): GameState {
  const s = createGame({
    mode: 'adventure', levelId: 't', seed: 7, grid: { cols: 3, rows: 3 }, carrots: 5, oops: 3, friends: true,
    goal, plan: PLAN, pace: null, par: { score: 100, mistakes: 1 }, ...over,
  });
  s.script = [];
  return s;
}
/** Something already out of a burrow (a friend far enough out to be known). */
function put(s: GameState, i: number, kind: Kind, len = UP): void {
  Object.assign(s.holes[i]!, { kind, phase: 'up', t: kind === 'friend' ? RISE_STEPS : 0, len, hp: kind === 'helmet' ? 2 : 1, who: 0, stage: 0, safe: false, march: 0, how: 'left', hitAt: -1000 });
}
/** Steps until `done` (or `max`), gathering what happened. */
function run(s: GameState, max: number, done?: (ev: readonly GameEvent[]) => boolean): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < max && s.status === 'playing'; i++) {
    const ev = tick(s);
    all.push(...ev);
    if (done?.(ev)) break;
  }
  return all;
}
const tapNow = (s: GameState, i: number): GameEvent[] => { tapAt(s, i); return [...tick(s)]; };
const of = <T extends GameEvent['type']>(ev: readonly GameEvent[], type: T) => ev.filter((e): e is Extract<GameEvent, { type: T }> => e.type === type);

describe('a round', () => {
  it('starts with empty burrows, all its carrots and its pop-ups dealt from its seed', () => {
    const a = createGame(configFromLevel(LEVELS[0]!));
    const b = createGame(configFromLevel(LEVELS[0]!));
    expect(a.holes).toHaveLength(4);
    expect(a.holes.every((h) => h.kind === null)).toBe(true);
    expect(a.carrots).toBe(CARROTS);
    expect(a.script.length).toBeGreaterThan(8);
    expect(a.script).toEqual(b.script);
    expect(timeLeft(a)).toBe(40);
    expect(totalSteps(a)).toBe(40 * 60);
    expect(STEP_MS).toBeCloseTo(16.667, 2);
  });

  it('tells before anything rises: the crumbs wiggle, then the mole is out', () => {
    const s = createGame(configFromLevel(LEVELS[0]!));
    const ev = run(s, 400, (e) => e.some((x) => x.type === 'up'));
    const tell = of(ev, 'tell')[0]!;
    const up = of(ev, 'up')[0]!;
    expect(up.hole).toBe(tell.hole);
    expect(up.kind).toBe('mole');
    expect(s.step).toBe(s.script[0]!.at + Math.round(LEVELS[0]!.plan.tell * 60));
    expect(s.holes[up.hole]!.phase).toBe('up');
    expect(s.holes[up.hole]!.len).toBeCloseTo(stayNow(s), 0);
  });

  it('keeps no more things out at once than the plan allows, and still deals every pop-up', () => {
    const s = createGame(configFromLevel(LEVELS[0]!));
    let most = 0;
    while (s.status === 'playing') {
      tick(s);
      most = Math.max(most, s.holes.filter((h) => h.kind !== null && h.phase !== 'down').length);
    }
    expect(most).toBe(1);
    // nobody tickled anything: the carrots are gone long before the clock
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('carrots');
    expect(s.carrots).toBe(0);
  });
});

describe('a tap', () => {
  it('tickles a mole that is out: points, a giggle on the way down, then the burrow is free again', () => {
    const s = garden();
    put(s, 4, 'mole');
    const ev = tapNow(s, 4);
    expect(of(ev, 'tickle')).toEqual([{ type: 'tickle', hole: 4, kind: 'mole', points: 10, combo: 1 }]);
    expect(s.score).toBe(10);
    expect(s.tickled).toBe(1);
    expect(s.holes[4]).toMatchObject({ phase: 'down', how: 'tickled', len: GIGGLE_STEPS });
    run(s, GIGGLE_STEPS + 1);
    expect(s.holes[4]!.kind).toBeNull();
  });

  it('is worth more for each mole tickled in a row, up to five times', () => {
    const s = garden();
    const points: number[] = [];
    for (let n = 0; n < 7; n++) {
      put(s, n, 'mole');
      points.push(of(tapNow(s, n), 'tickle')[0]!.points);
    }
    expect(points).toEqual([10, 20, 30, 40, 50, 50, 50]);
    expect(multiplier(s)).toBe(MAX_COMBO);
    expect(s.maxCombo).toBe(7);
  });

  it('on an empty burrow loses the combo and nothing else; a moment too early or too late loses nothing', () => {
    const s = garden();
    put(s, 0, 'mole'); tapNow(s, 0);
    put(s, 1, 'mole'); tapNow(s, 1);
    expect(s.combo).toBe(2);
    // burrow 0's mole is still on its way down
    expect(tapNow(s, 0).map((e) => e.type)).toEqual(['puff']);
    expect(s.combo).toBe(2);
    Object.assign(s.holes[5]!, { kind: 'mole', phase: 'tell', t: 0, len: TELL });
    expect(tapNow(s, 5).map((e) => e.type)).toEqual(['puff']);
    expect(s.combo).toBe(2);
    expect(tapNow(s, 8).map((e) => e.type)).toEqual(['miss']);
    expect(s.combo).toBe(0);
    expect(s.mistakes).toBe(0);
    expect(s.carrots).toBe(5);
  });

  it('waits for the next step, a few at a time, and ignores a burrow that is not there', () => {
    const s = garden();
    tapAt(s, -1); tapAt(s, 9); tapAt(s, 99);
    expect(s.taps).toEqual([]);
    for (let n = 0; n < 20; n++) tapAt(s, n % 9);
    expect(s.taps).toHaveLength(8);
    tick(s);
    expect(s.taps).toEqual([]);
    expect(s.tapAt).toBe(s.step);
  });

  it('takes two on a mole with a pot: the first knocks the pot off', () => {
    const s = garden();
    put(s, 2, 'helmet');
    expect(tapNow(s, 2).map((e) => e.type)).toEqual(['pot']);
    expect(s.score).toBe(0);
    expect(s.holes[2]).toMatchObject({ phase: 'up', hp: 1 });
    expect(of(tapNow(s, 2), 'tickle')[0]).toMatchObject({ kind: 'helmet', points: POINTS.helmet });
  });

  it('on a friend is an oops: the combo is lost, it counts as a mistake, and the third ends the round', () => {
    const s = garden();
    put(s, 0, 'mole'); tapNow(s, 0);
    put(s, 1, 'friend');
    const ev = tapNow(s, 1);
    expect(of(ev, 'oops')[0]).toMatchObject({ hole: 1, left: OOPS - 1 });
    expect(s.combo).toBe(0);
    expect(s.mistakes).toBe(1);
    expect(s.score).toBe(10);
    expect(s.holes[1]).toMatchObject({ phase: 'down', how: 'oops' });
    put(s, 2, 'friend'); tapNow(s, 2);
    put(s, 3, 'friend');
    const last = tapNow(s, 3);
    expect(of(last, 'lost')[0]!.cause).toBe('friends');
    expect(s.status).toBe('lost');
    expect(tick(s)).toHaveLength(0);
  });
});

describe('a tap as something comes out', () => {
  it('on a friend still on the way out is no mistake: the finger was coming down before anyone could see who it was', () => {
    const s = garden();
    put(s, 0, 'mole'); tapNow(s, 0);
    put(s, 1, 'friend'); s.holes[1]!.t = 0;
    const ev = tapNow(s, 1);
    expect(of(ev, 'puff')).toHaveLength(1);
    expect(of(ev, 'oops')).toHaveLength(0);
    expect([s.oops, s.mistakes, s.combo]).toEqual([0, 0, 1]);
    // a moment later it is out, and a tap is a tap
    run(s, RISE_STEPS);
    expect(of(tapNow(s, 1), 'oops')).toHaveLength(1);
  });
});

describe('what is left alone', () => {
  it('a mole nobody tickles leaves with a carrot: a mistake, and the combo is lost', () => {
    const s = garden();
    put(s, 0, 'mole'); tapNow(s, 0);
    put(s, 3, 'mole', 20);
    const ev = run(s, 30);
    expect(of(ev, 'stolen')).toEqual([{ type: 'stolen', hole: 3, left: 4, saved: null }]);
    expect(s.carrots).toBe(4);
    expect(s.stolen).toBe(1);
    expect(s.mistakes).toBe(1);
    expect(s.combo).toBe(0);
    expect(s.holes[3]).toMatchObject({ phase: 'down', how: 'took', len: DOWN_STEPS });
  });

  it('a golden mole, a friend and a gift go back in by themselves and take nothing', () => {
    const s = garden();
    put(s, 0, 'gold', 10); put(s, 1, 'friend', 10); put(s, 2, 'sun', 10);
    const ev = run(s, 40);
    expect(of(ev, 'stolen')).toHaveLength(0);
    expect(s.carrots).toBe(5);
    expect(s.mistakes).toBe(0);
    expect(s.holes.slice(0, 3).every((h) => h.kind === null)).toBe(true);
  });

  it('the last carrot gone ends the round', () => {
    const s = garden();
    s.carrots = 1;
    put(s, 0, 'quick', 5);
    const ev = run(s, 10);
    expect(of(ev, 'lost')[0]!.cause).toBe('carrots');
    expect(s.status).toBe('lost');
  });

  it('each kind stays out its own share of a plain mole’s stay', () => {
    const s = garden();
    for (const [i, kind] of (['mole', 'helmet', 'quick', 'gold', 'sleepy', 'friend'] as const).entries()) {
      Object.assign(s.holes[i]!, { kind, phase: 'tell', t: TELL - 1, len: TELL, hp: 1 });
    }
    Object.assign(s.holes[6]!, { kind: 'slow', phase: 'tell', t: TELL - 1, len: TELL, hp: 1 });
    const ev = tick(s);
    expect(of(ev, 'up')).toHaveLength(7);
    const stay = stayNow(s);
    expect(stay).toBeCloseTo(120, 0);
    expect(s.holes[0]!.len).toBeCloseTo(stay);
    expect(s.holes[1]!.len).toBeCloseTo(stay * STAY.helmet);
    expect(s.holes[2]!.len).toBeCloseTo(stay * STAY.quick);
    expect(s.holes[3]!.len).toBeCloseTo(stay * STAY.gold);
    expect(s.holes[5]!.len).toBeCloseTo(stay * STAY.friend);
    // a gift never hurries
    expect(s.holes[6]!.len).toBe(180);
    expect(isGift('slow')).toBe(true);
    expect(isGift('mole')).toBe(false);
    expect(isMole('gold')).toBe(true);
    expect(isMole('friend')).toBe(false);
    expect(isMole(null)).toBe(false);
  });
});

describe('a garden that eases for a child who is losing carrots', () => {
  const EASING: Plan = { ...PLAN, ease: 0.5 };

  it('gives a breather when a carrot is taken: nothing new rises for a moment, and the moles already out wait', () => {
    const s = garden(undefined, { plan: EASING });
    put(s, 0, 'mole', 5); put(s, 1, 'mole', 20); put(s, 2, 'friend', 20);
    s.script = [{ at: 10, kind: 'mole', hole: -1 }];
    run(s, 5);
    expect(s.carrots).toBe(4);
    // the other mole, which had a quarter of a second left, now has two and a half; the friend goes as it would have
    expect(s.holes[1]!.len - s.holes[1]!.t).toBeGreaterThanOrEqual(WAIT_STEPS - 1);
    expect(s.holes[2]!.len).toBe(20);
    // the pop-up due at step 10 waits for the breather to pass
    run(s, BREATH_STEPS - 1);
    expect(s.step).toBe(5 + BREATH_STEPS - 1);
    expect(s.next).toBe(0);
    expect(of([...tick(s)], 'tell')).toHaveLength(1);
    expect(s.next).toBe(1);
    // one carrot lost is only that: the pace itself has not changed, so the third star is never won in an eased garden
    expect(eased(s)).toBe(0);
    expect(capNow(s)).toBe(3);
    expect(stayNow(s)).toBeCloseTo(120);
    expect(s.holes[1]!.phase).toBe('up');
    expect(s.carrots).toBe(4);
  });

  it('from the second carrot on, the moles are more patient and fewer come at once', () => {
    const s = garden(undefined, { plan: EASING });
    put(s, 0, 'mole', 3); run(s, 4);
    put(s, 1, 'mole', 3); run(s, 4);
    expect(s.stolen).toBe(2);
    expect(eased(s)).toBe(1);
    expect(stayNow(s)).toBeCloseTo(120 * 1.5);
    expect(capNow(s)).toBe(2);
    s.stolen = 4;
    expect(eased(s)).toBe(3);
    expect(stayNow(s)).toBeCloseTo(120 * 2.5);
    // never fewer than one at a time
    expect(capNow(s)).toBe(1);
    // and the next mole out stays that much longer
    s.rest = 0;
    s.script = [{ at: 1, kind: 'mole', hole: 5 }];
    run(s, TELL + 2, (ev) => ev.some((e) => e.type === 'up'));
    expect(s.holes[5]!.len).toBeCloseTo(120 * 2.5);
  });

  it('holds a row back for room once it has eased, and not before', () => {
    const row = [0, 1, 2, 3].map((hole) => ({ at: 1 + hole * SWEEP_STEPS, kind: 'mole' as const, hole }));
    const s = garden(undefined, { plan: { ...EASING, cap: 1 } });
    s.script = row;
    run(s, 1 + 3 * SWEEP_STEPS);
    expect(s.next).toBe(4);
    const e = garden(undefined, { plan: EASING });
    e.script = row;
    e.stolen = 3;
    tick(e);
    expect(capNow(e)).toBe(1);
    expect(e.next).toBe(1);
    // the next of the row comes when the first has been dealt with
    run(e, TELL + 2);
    tapNow(e, 0);
    tick(e);
    expect(e.next).toBe(2);
    expect(e.holes[1]).toMatchObject({ kind: 'mole', phase: 'tell' });
  });

  it('is a matter of the level: where the plan does not ease, a carrot lost changes nothing', () => {
    const s = garden();
    put(s, 0, 'mole', 3); put(s, 1, 'mole', 30);
    run(s, 4);
    expect(s.stolen).toBe(1);
    expect(s.rest).toBe(0);
    expect(s.holes[1]!.len).toBe(30);
    s.stolen = 4;
    expect(eased(s)).toBe(0);
    expect(capNow(s)).toBe(3);
    expect(stayNow(s)).toBeCloseTo(120);
    // the fence and the spare chance are not carrots lost: endless has no easing at all
    const endless = createGame(configForEndless('calm', 1));
    endless.stolen = 4;
    expect(eased(endless)).toBe(0);
    for (const l of LEVELS) expect(l.plan.ease > 0, l.id).toBe(l.unit > 1);
  });
});

describe('the sleepy mole', () => {
  it('rolls over at the first tickle and comes out of another burrow, where the second tickle counts', () => {
    const s = garden();
    put(s, 4, 'sleepy');
    const ev = tapNow(s, 4);
    const yawn = of(ev, 'yawn')[0]!;
    expect(yawn).toMatchObject({ hole: 4, points: POINTS.nudge, combo: 1 });
    expect(yawn.to).not.toBe(4);
    expect(of(ev, 'tell')[0]!.hole).toBe(yawn.to);
    expect(s.tickled).toBe(0);
    expect(s.holes[4]).toMatchObject({ phase: 'down', how: 'moved' });
    expect(s.holes[yawn.to]).toMatchObject({ kind: 'sleepy', phase: 'tell', stage: 1 });
    const up = run(s, TELL + 2, (e) => e.some((x) => x.type === 'up'));
    expect(of(up, 'up')[0]).toMatchObject({ hole: yawn.to, kind: 'sleepy' });
    const tickle = of(tapNow(s, yawn.to), 'tickle')[0]!;
    expect(tickle).toMatchObject({ kind: 'sleepy', points: (POINTS.sleepy - POINTS.nudge) * 2, combo: 2 });
    expect(s.tickled).toBe(1);
    expect(s.score).toBe(POINTS.nudge + (POINTS.sleepy - POINTS.nudge) * 2);
  });

  it('takes a carrot from its second burrow if it is left there, and is tickled at once when no other burrow is free', () => {
    const s = garden();
    put(s, 0, 'sleepy');
    const to = of(tapNow(s, 0), 'yawn')[0]!.to;
    const ev = run(s, TELL + UP + 5);
    expect(of(ev, 'stolen')[0]).toMatchObject({ hole: to });

    const full = garden();
    for (let i = 0; i < 9; i++) put(full, i, i === 0 ? 'sleepy' : 'friend');
    const tickle = of(tapNow(full, 0), 'tickle')[0]!;
    expect(tickle).toMatchObject({ kind: 'sleepy', points: POINTS.sleepy });
    expect(full.tickled).toBe(1);
  });
});

describe('the gifts', () => {
  it('the clock makes the moles patient: they stay out twice as long while it runs', () => {
    const s = garden();
    put(s, 0, 'slow');
    const ev = tapNow(s, 0);
    expect(of(ev, 'gift')[0]).toMatchObject({ hole: 0, kind: 'slow' });
    expect(s.power.slow).toBe(POWER_STEPS.slow);
    expect(s.gifts).toBe(1);
    expect(s.combo).toBe(0);
    put(s, 1, 'mole', 20);
    run(s, 30);
    expect(s.holes[1]!.phase).toBe('up');
    expect(s.carrots).toBe(5);
    run(s, 12);
    expect(s.carrots).toBe(4);
  });

  it('the sunflower doubles every mole for a while', () => {
    const s = garden();
    put(s, 0, 'sun'); tapNow(s, 0);
    expect(s.power.double).toBe(POWER_STEPS.double);
    put(s, 1, 'gold');
    expect(of(tapNow(s, 1), 'tickle')[0]!.points).toBe(POINTS.gold * 2);
    expect(s.golds).toBe(1);
    run(s, POWER_STEPS.double);
    expect(s.power.double).toBe(0);
    put(s, 2, 'mole');
    expect(of(tapNow(s, 2), 'tickle')[0]!.points).toBe(POINTS.mole * 2);
  });

  it('the scarecrow sends a mole out of every free burrow, and none of them takes a carrot', () => {
    const s = garden();
    put(s, 0, 'scare'); put(s, 1, 'friend', 600);
    tapNow(s, 0);
    const out = s.holes.filter((h) => h.kind === 'mole' && h.phase === 'up' && h.safe);
    expect(out).toHaveLength(7);
    expect(out[0]!.len).toBe(SCARE_STEPS);
    expect(s.holes[1]!.kind).toBe('friend');
    expect(of(tapNow(s, 5), 'tickle')[0]!.points).toBe(10);
    const ev = run(s, SCARE_STEPS + 5);
    expect(of(ev, 'stolen')).toHaveLength(0);
    expect(s.carrots).toBe(5);
  });
});

describe('the big feather (D-254)', () => {
  const armed = () => { const s = garden(); put(s, 8, 'feather'); tapNow(s, 8); run(s, 20); return s; };

  it('knows the burrows next door: beside, above and below, never across a corner or over an edge', () => {
    expect(nextDoor(4, 3, 3).sort()).toEqual([1, 3, 5, 7]);
    expect(nextDoor(2, 3, 3).sort()).toEqual([1, 5]);
    expect(nextDoor(3, 3, 3).sort()).toEqual([0, 4, 6]);
  });

  it('for a while a tap tickles the moles next door too, each one more in a row', () => {
    const s = armed();
    expect(s.power.feather).toBeGreaterThan(POWER_STEPS.feather - 30);
    expect(s.gifts).toBe(1);
    put(s, 4, 'mole'); put(s, 3, 'quick'); put(s, 1, 'helmet'); put(s, 0, 'mole');
    const ev = tapNow(s, 4);
    expect(of(ev, 'tickle').map((e) => e.hole).sort()).toEqual([3, 4]);
    expect(of(ev, 'tickle').at(-1)!.combo).toBe(2);
    // a pot comes off next door as it does under the finger; the corner is out of reach
    expect(of(ev, 'pot').map((e) => e.hole)).toEqual([1]);
    expect(s.holes[0]!.phase).toBe('up');
    expect(of(ev, 'brush')).toEqual([{ type: 'brush', hole: 4, reached: 2 }]);
    s.power.feather = 0;
    put(s, 4, 'mole'); put(s, 5, 'mole');
    expect(of(tapNow(s, 4), 'tickle')).toHaveLength(1);
    expect(s.holes[5]!.phase).toBe('up');
  });

  it('makes a tap between two moles a good one, and only brushes the friends and the gifts next door', () => {
    const s = armed();
    s.combo = 2;
    put(s, 3, 'mole'); put(s, 5, 'mole'); put(s, 1, 'friend'); put(s, 7, 'sun');
    const ev = tapNow(s, 4);
    expect(of(ev, 'tickle')).toHaveLength(2);
    expect(of(ev, 'miss')).toHaveLength(0);
    expect(s.combo).toBe(4);
    expect(s.oops).toBe(0);
    expect(s.holes[1]!.phase).toBe('up');
    expect(s.holes[7]!.phase).toBe('up');
    // a friend under the finger is still a friend, and a tap that reaches nobody is still an empty one
    expect(of(tapNow(s, 1), 'oops')).toHaveLength(1);
    run(s, 40, () => false);
    s.holes.forEach((h) => { h.kind = null; });
    expect(of(tapNow(s, 4), 'miss')).toHaveLength(1);
  });

  it('has the bot tap where most moles are reached', () => {
    const s = armed();
    put(s, 3, 'mole', 300); put(s, 5, 'mole', 300); put(s, 1, 'mole', 300); put(s, 0, 'friend', 300);
    run(s, SHARP.react + 1);
    botMove(s);
    expect(s.taps).toEqual([4]);
  });
});

describe('the goal and the clock', () => {
  it('says so once when so many moles are tickled, and wins at the end of the clock with a little for each carrot', () => {
    const s = garden({ kind: 'count', n: 2 });
    put(s, 0, 'mole'); tapNow(s, 0);
    expect(goalReached(s)).toBe(false);
    expect(goalProgress(s)).toEqual({ value: 1, max: 2 });
    put(s, 1, 'mole');
    expect(of(tapNow(s, 1), 'goal')).toHaveLength(1);
    put(s, 2, 'mole');
    expect(of(tapNow(s, 2), 'goal')).toHaveLength(0);
    expect(goalProgress(s)).toEqual({ value: 2, max: 2 });
    const before = s.score;
    const ev = run(s, 31 * 60);
    expect(of(ev, 'won')[0]!.bonus).toBe(POINTS.carrot * 5);
    expect(s.status).toBe('won');
    expect(s.step).toBe(30 * 60);
    expect(s.score).toBe(before + 100);
    expect(timeLeft(s)).toBe(0);
  });

  it('fills its bar a second time after the goal, with the time left: full again only as the round ends (D-246)', () => {
    const s = garden({ kind: 'count', n: 1 });
    run(s, 10 * 60);
    put(s, 0, 'mole'); tapNow(s, 0);
    expect(barProgress(s)).toEqual({ value: 1, max: 1 });
    run(s, 2 * 60);
    const at = barProgress(s)!;
    expect(at).toMatchObject({ value: 2, time: true });
    expect(at.max).toBeGreaterThanOrEqual(19);
    let last = at.value;
    while (s.status === 'playing') {
      const b = barProgress(s)!;
      expect(b.value).toBeGreaterThanOrEqual(last);
      if (s.step < 29 * 60) expect(b.value).toBeLessThan(b.max);
      last = b.value;
      tick(s);
    }
    expect(s.status).toBe('won');
    expect(barProgress(s)!.value).toBe(at.max);
  });

  it('is lost when the clock runs out before the goal', () => {
    const s = garden({ kind: 'score', n: 500 });
    put(s, 0, 'mole'); tapNow(s, 0);
    expect(goalProgress(s)).toEqual({ value: 10, max: 500 });
    const ev = run(s, 31 * 60);
    expect(of(ev, 'lost')[0]!.cause).toBe('time');
    expect(adventureStars(s)).toBe(0);
    expect(xpFor(s, 0)).toBe(0);
    expect(outcomeOf(s)).toMatchObject({ won: false, stars: 0, cause: 'time', score: 10 });
  });

  it('a chance buys more time when the clock runs out before the goal, with moles in it', () => {
    const s = garden({ kind: 'gold', n: 2 }, { plan: { ...PLAN, mix: { mole: 1, gold: 0 } } });
    applyBoosts(s, ['chance']);
    const ev = run(s, 30 * 60);
    expect(of(ev, 'more')).toHaveLength(1);
    expect([s.status, s.spare, timeLeft(s)]).toEqual(['playing', 0, MORE_SEC]);
    while (s.status === 'playing') { botMove(s); ev.push(...tick(s)); }
    // the golden moles still missing come first, so the goal can be reached
    expect([s.status, s.golds, s.step]).toEqual(['won', 2, (30 + MORE_SEC) * 60]);

    const late = garden({ kind: 'score', n: 5000 });
    applyBoosts(late, ['chance']);
    late.carrots = 99;
    run(late, 60 * 60);
    expect([late.status, late.cause, late.step]).toEqual(['lost', 'time', (30 + MORE_SEC) * 60]);
  });

  it('a round that has met its goal is won even when friends or carrots stop it before the clock', () => {
    const s = garden({ kind: 'count', n: 1 });
    put(s, 0, 'mole'); tapNow(s, 0);
    expect(s.goalMet).toBe(true);
    for (let i = 1; i <= 3; i++) { put(s, i, 'friend'); tapNow(s, i); }
    expect(s.status).toBe('won');
    // (the goal and, with the carrots kept, the score; not the star for few mistakes)
    expect([enoughScore(s), fewMistakes(s), adventureStars(s)]).toEqual([true, false, 2]);
  });

  it('a chance forgives the friend that would have stopped a round, and only that one', () => {
    const s = garden({ kind: 'count', n: 9 });
    applyBoosts(s, ['chance']);
    const ev: GameEvent[] = [];
    for (let i = 1; i <= 3; i++) { put(s, i, 'friend'); ev.push(...tapNow(s, i)); }
    expect(of(ev, 'oops').map((e) => e.spare)).toEqual([false, false, true]);
    expect([s.status, s.spare, s.oops, s.mistakes]).toEqual(['playing', 0, 2, 3]);
    put(s, 4, 'friend'); tapNow(s, 4);
    expect([s.status, s.cause]).toEqual(['lost', 'friends']);
  });

  it('a row held up by a carrot just taken still pops one after another', () => {
    const s = garden({ kind: 'count', n: 99 }, { plan: { ...PLAN, ease: 0.5 } });
    s.script = [0, 1, 2].map((c) => ({ at: 10 + c * SWEEP_STEPS, kind: 'mole', hole: 3 + c }));
    s.rest = BREATH_STEPS;
    const at: number[] = [];
    for (let i = 0; i < 200; i++) for (const e of tick(s)) if (e.type === 'tell') at.push(s.step);
    expect(at).toHaveLength(3);
    expect(at.slice(1).map((n, i) => n - at[i]!)).toEqual([SWEEP_STEPS, SWEEP_STEPS]);
  });

  it('counts only golden moles where the goal says so', () => {
    const s = garden({ kind: 'gold', n: 1 });
    put(s, 0, 'mole'); tapNow(s, 0);
    expect(goalReached(s)).toBe(false);
    expect(goalProgress(s)).toEqual({ value: 0, max: 1 });
    put(s, 1, 'gold');
    expect(of(tapNow(s, 1), 'goal')).toHaveLength(1);
    expect(goalProgress(s)).toEqual({ value: 1, max: 1 });
  });

  it('keeps the carrots: lost as soon as fewer are left than asked, won by lasting the clock', () => {
    const s = garden({ kind: 'carrots', n: 4 });
    expect(goalProgress(s)).toEqual({ value: 0, max: 30 });
    put(s, 0, 'mole', 5);
    run(s, 120);
    expect(s.status).toBe('playing');
    expect(goalProgress(s)).toEqual({ value: 2, max: 30 });
    put(s, 1, 'mole', 5);
    expect(of(run(s, 10), 'lost')[0]!.cause).toBe('carrots');

    const kept = garden({ kind: 'carrots', n: 4 });
    const ev = run(kept, 31 * 60);
    expect(of(ev, 'goal')).toHaveLength(0);
    expect(kept.status).toBe('won');
    expect(goalProgress(kept)).toEqual({ value: 30, max: 30 });
  });

  it('gives each star on its own: the goal, the par score, few mistakes', () => {
    const s = garden({ kind: 'count', n: 1 });
    put(s, 0, 'mole'); tapNow(s, 0);
    put(s, 1, 'mole', 3); put(s, 2, 'mole', 3);
    run(s, 31 * 60);
    expect(s.status).toBe('won');
    // 10 points and three carrots' worth: under the par of 100; two carrots lost, one allowed
    expect(s.score).toBe(10 + 3 * POINTS.carrot);
    expect(enoughScore(s)).toBe(false);
    expect(fewMistakes(s)).toBe(false);
    expect(adventureStars(s)).toBe(1);
    expect(xpFor(s, 1)).toBe(15);
    s.cfg = { ...s.cfg, par: { score: 70, mistakes: 2 } };
    expect(adventureStars(s)).toBe(3);
    expect(outcomeOf(s)).toMatchObject({ mode: 'adventure', won: true, stars: 3, foodEaten: 1, maxCombo: 1, xp: 25, durationMs: 30_000 });
    expect(outcomeOf(s).cause).toBeUndefined();
  });
});

describe('the keys and the cursor', () => {
  it('gives every burrow the letter at its place on the keyboard, and its number', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => keyOf(i, 3)).join('')).toBe('qweasdzxc');
    expect(Array.from({ length: 12 }, (_, i) => keyOf(i, 4)).join('')).toBe('qwerasdfzxcv');
    expect(keyOf(3, 2)).toBe('s');
    expect(holeForKey('q', 3, 3)).toBe(0);
    expect(holeForKey('d', 3, 3)).toBe(5);
    expect(holeForKey('c', 3, 3)).toBe(8);
    expect(holeForKey('v', 4, 3)).toBe(11);
    // a letter past the garden's edge is nobody's
    expect(holeForKey('e', 2, 2)).toBe(-1);
    expect(holeForKey('z', 2, 2)).toBe(-1);
    expect(holeForKey('r', 3, 3)).toBe(-1);
    expect(holeForKey('1', 3, 3)).toBe(0);
    expect(holeForKey('9', 3, 3)).toBe(8);
    expect(holeForKey('0', 4, 3)).toBe(9);
    expect(holeForKey('-', 4, 3)).toBe(10);
    expect(holeForKey('=', 4, 3)).toBe(11);
    expect(holeForKey('0', 3, 3)).toBe(-1);
    expect(holeForKey('=', 3, 3)).toBe(-1);
    expect(holeForKey('5', 2, 2)).toBe(-1);
    expect(holeForKey('p', 4, 3)).toBe(-1);
    expect(holeForKey('Enter', 4, 3)).toBe(-1);
  });

  it('moves the cursor a burrow at a time, never off the garden, and taps under it', () => {
    const s = garden();
    expect(s.cursor).toBe(0);
    moveCursor(s, -1, 0); moveCursor(s, 0, -1);
    expect(s.cursor).toBe(0);
    moveCursor(s, 1, 0); moveCursor(s, 0, 1);
    expect(s.cursor).toBe(4);
    for (let n = 0; n < 5; n++) { moveCursor(s, 1, 0); moveCursor(s, 0, 1); }
    expect(s.cursor).toBe(8);
    put(s, 8, 'mole');
    tapCursor(s);
    expect(of(tick(s), 'tickle')[0]!.hole).toBe(8);
  });
});

describe('the script', () => {
  const plan: Plan = { ...PLAN, sec: 60, gap: [1.2, 0.8], atOnce: 3, mix: { mole: 3, quick: 1, friend: 1, gold: 0.5 }, first: ['helmet', 'friend'], gifts: ['sun', 'scare'], rows: 2 };

  it('deals pop-ups in order of time, inside the clock, starting with what the level shows first', () => {
    const script = buildScript({ rng: 11 }, plan, 4, 3);
    expect(script.map((sp) => sp.at)).toEqual([...script.map((sp) => sp.at)].sort((a, b) => a - b));
    expect(script[0]).toEqual({ at: 60, kind: 'helmet', hole: -1 });
    expect(script.filter((sp) => sp.hole < 0 && !isGift(sp.kind))[1]!.kind).toBe('friend');
    expect(script.at(-1)!.at).toBeLessThan((60 - 2) * 60);
    expect(script.filter((sp) => sp.kind === 'sun')).toHaveLength(1);
    expect(script.filter((sp) => sp.kind === 'scare')).toHaveLength(1);
    expect(buildScript({ rng: 11 }, plan, 4, 3)).toEqual(script);
    expect(buildScript({ rng: 12 }, plan, 4, 3)).not.toEqual(script);
  });

  it('pops a whole row from left to right, and sometimes two or three things at the same moment', () => {
    const script = buildScript({ rng: 11 }, plan, 4, 3);
    const fixed = script.filter((sp) => sp.hole >= 0);
    expect(fixed).toHaveLength(8);
    for (let n = 0; n < 8; n += 4) {
      const row = fixed.slice(n, n + 4);
      expect(row.map((sp) => sp.hole % 4)).toEqual([0, 1, 2, 3]);
      expect(new Set(row.map((sp) => Math.floor(sp.hole / 4))).size).toBe(1);
      expect(row.map((sp) => sp.at - row[0]!.at)).toEqual([0, SWEEP_STEPS, SWEEP_STEPS * 2, SWEEP_STEPS * 3]);
      expect(row.every((sp) => sp.kind === 'mole')).toBe(true);
    }
    const free = script.filter((sp) => sp.hole < 0 && !isGift(sp.kind));
    expect(free.some((sp, i) => i > 0 && sp.at - free[i - 1]!.at === 5)).toBe(true);
  });

  it('picks kinds by their weights, and never a second friend for the same moment', () => {
    const r = { rng: 3 };
    const seen = new Set<string>();
    for (let n = 0; n < 300; n++) seen.add(pickKind(r, plan.mix));
    expect([...seen].sort()).toEqual(['friend', 'gold', 'mole', 'quick']);
    for (let n = 0; n < 300; n++) expect(pickKind(r, plan.mix, true)).not.toBe('friend');
    expect(pickKind(r, {})).toBe('mole');
  });

  it('knows what its moles are worth with no combo', () => {
    expect(scriptWorth([{ at: 1, kind: 'mole', hole: -1 }, { at: 2, kind: 'gold', hole: -1 }, { at: 3, kind: 'friend', hole: -1 }, { at: 4, kind: 'sun', hole: -1 }, { at: 5, kind: 'sleepy', hole: 2 }]))
      .toEqual({ worth: 10 + 50 + 30, moles: 3, golds: 1 });
    expect(parScore(LEVELS[0]!) % 10).toBe(0);
    expect(hasFriends(LEVELS[0]!.plan)).toBe(false);
    expect(hasFriends(LEVELS[8]!.plan)).toBe(true);
  });

  it('waits for room: a pop-up meant for a busy burrow takes another, and none comes while the garden is full', () => {
    const s = garden();
    put(s, 4, 'friend', 600);
    s.script = [{ at: 1, kind: 'mole', hole: 4 }];
    const ev = tick(s);
    const at = of(ev, 'tell')[0]!.hole;
    expect(at).not.toBe(4);
    expect(s.next).toBe(1);
    const full = garden();
    for (let i = 0; i < 9; i++) put(full, i, 'friend', 600);
    full.script = [{ at: 1, kind: 'slow', hole: -1 }];
    tick(full);
    expect(full.next).toBe(0);
  });
});

describe('the boosts of an endless run', () => {
  it('offers four the shop sells', () => {
    expect(BOOSTS).toEqual(['slow', 'double', 'chance', 'shield']);
    for (const b of BOOSTS) expect(BOOST_PRICES[b]).toBeGreaterThan(0);
  });

  it('start the powers, and stop the first moles: the fence two, the spare chance one more', () => {
    const s = createGame(configForEndless('classic', 5));
    applyBoosts(s, ['slow', 'double', 'chance', 'shield']);
    expect(s.power).toEqual({ slow: BOOST_STEPS.slow, double: BOOST_STEPS.double, feather: 0 });
    expect(s.fence).toBe(FENCE);
    expect(s.spare).toBe(1);
    s.waveLeft = 1e9; s.spawnIn = 1e9;
    const saved: Array<string | null> = [];
    for (let n = 0; n < 4; n++) {
      put(s, n, 'mole', 2);
      saved.push(of(run(s, 8), 'stolen')[0]!.saved);
    }
    expect(saved).toEqual(['fence', 'fence', 'spare', null]);
    expect(s.carrots).toBe(4);
    expect(s.mistakes).toBe(1);
    expect(s.fence + s.spare).toBe(0);
  });
});

describe('endless', () => {
  it('has no clock and no goal, and starts with the carrots of its difficulty', () => {
    for (const d of ['calm', 'classic', 'turbo'] as const) {
      const s = createGame(configForEndless(d, 1));
      expect(timeLeft(s)).toBeNull();
      expect(goalProgress(s)).toBeNull();
      expect(goalReached(s)).toBe(false);
      expect(s.carrots).toBe(ENDLESS[d].carrots);
      expect(s.holes).toHaveLength(ENDLESS[d].grid[0] * ENDLESS[d].grid[1]);
      expect(s.script).toHaveLength(0);
    }
    expect([ENDLESS.calm.carrots, ENDLESS.classic.carrots, ENDLESS.turbo.carrots]).toEqual([7, 5, 4]);
  });

  it('comes in waves with a calm moment between them, each a little quicker, with more out at once', () => {
    const s = createGame(configForEndless('classic', 3));
    const gap1 = gapNow(s);
    const stay1 = stayNow(s);
    const cap1 = capNow(s);
    const pace = ENDLESS.classic.pace;
    let quiet = 0;
    let waveAt = 0;
    for (let n = 0; n < 60 * 60 && s.wave < 2; n++) {
      botMove(s);
      const ev = tick(s);
      if (s.rest > 0 && !ev.some((e) => e.type === 'tell')) quiet++;
      if (ev.some((e) => e.type === 'wave')) waveAt = s.step;
    }
    expect(s.wave).toBe(2);
    expect(waveAt).toBe(Math.round((pace.waveSec + pace.restSec) * 60));
    // nothing new stirs for the whole of the calm moment
    expect(quiet).toBe(Math.round(pace.restSec * 60));
    expect(gapNow(s)).toBeCloseTo(gap1 * pace.ramp);
    expect(stayNow(s)).toBeLessThan(stay1);
    s.wave = 60;
    expect(gapNow(s)).toBe(pace.gap[1]);
    expect(stayNow(s)).toBe(pace.stay[1] * 60);
    expect(capNow(s)).toBeGreaterThan(cap1);
    expect(capNow(s)).toBeLessThan(s.holes.length);
  });

  it('brings new kinds as the waves go, and a gift in every wave from the second', () => {
    const s = createGame(configForEndless('turbo', 9));
    const seen = new Map<Kind, number>();
    for (let n = 0; n < 60 * 240; n++) {
      botMove(s);
      for (const e of tick(s)) if (e.type === 'up' && !seen.has(e.kind)) seen.set(e.kind, s.wave);
    }
    expect(seen.get('mole')).toBe(1);
    expect(seen.get('quick')).toBeGreaterThanOrEqual(2);
    expect(seen.get('friend')).toBeGreaterThanOrEqual(3);
    expect(seen.get('helmet')).toBeGreaterThanOrEqual(4);
    expect(seen.get('sleepy')).toBeGreaterThanOrEqual(6);
    expect([...seen.keys()].filter(isGift).length).toBeGreaterThan(0);
    expect(s.gifts).toBeGreaterThan(3);
  });

  it('grows a carrot back every so many points, never past what it began with, and forgets a friend tapped', () => {
    const s = createGame(configForEndless('classic', 5));
    s.waveLeft = 1e9; s.spawnIn = 1e9;
    const { regrow } = ENDLESS.classic.pace;
    s.carrots = 3;
    s.oops = 2;
    s.score = regrow - 10;
    put(s, 0, 'mole');
    const ev = tapNow(s, 0);
    expect(of(ev, 'grown')).toEqual([{ type: 'grown', carrots: 4 }]);
    expect(s.oops).toBe(1);
    expect(s.nextGrow).toBe(regrow * 2);
    s.carrots = 5;
    s.score = regrow * 2;
    expect(of(tick(s), 'grown')).toHaveLength(0);
    expect(s.carrots).toBe(5);
    expect(s.oops).toBe(0);
  });

  it('ends when the carrots are gone, or at too many friends; its stars are score thresholds', () => {
    const s = createGame(configForEndless('calm', 5));
    run(s, 60 * 600);
    expect(s.status).toBe('lost');
    expect(s.cause).toBe('carrots');
    expect(endlessStars(s)).toBe(0);
    s.score = ENDLESS.calm.starsAt[1];
    expect(endlessStars(s)).toBe(2);
    expect(xpFor(s, 2)).toBe(50);
    expect(outcomeOf(s, s.score - 1)).toMatchObject({ mode: 'endless', difficulty: 'calm', won: true, newBest: true, stars: 2 });
    expect(outcomeOf(s, s.score)).toMatchObject({ won: false, newBest: false });
    const f = createGame(configForEndless('turbo', 5));
    f.waveLeft = 1e9; f.spawnIn = 1e9;
    for (let n = 0; n < ENDLESS.turbo.oops; n++) { put(f, n, 'friend'); tapNow(f, n); }
    expect(f.cause).toBe('friends');
  });
});

describe('the moles’ parade (D-254)', () => {
  const parade = (carrots: number) => {
    const s = createGame(configForEndless('classic', 5));
    s.wave = PARADE_EVERY; s.waveLeft = 1; s.carrots = carrots;
    return s;
  };

  it('walks every burrow, row after row, there and back', () => {
    expect(paradePath(3, 2)).toEqual([0, 1, 2, 5, 4, 3]);
  });

  it('comes after every third wave: a mole out of each burrow in turn, none of whom takes a carrot, and then the next wave', () => {
    const s = parade(3);
    expect(of([...tick(s)], 'parade')).toHaveLength(1);
    const ev = run(s, 60 * 30, (e) => e.some((x) => x.type === 'wave'));
    expect(of(ev, 'up').map((e) => e.hole)).toEqual(paradePath(3, 3));
    expect(of(ev, 'stolen')).toHaveLength(0);
    expect(of(ev, 'back')).toHaveLength(0);
    expect(s.carrots).toBe(3);
    expect(s.mistakes).toBe(0);
    expect(s.wave).toBe(PARADE_EVERY + 1);
    const plain = parade(3);
    plain.wave = PARADE_EVERY + 1;
    expect(of(run(plain, 60 * 20), 'parade')).toHaveLength(0);
  });

  it('ends with the one who brings a carrot back; a garden that has them all gets points', () => {
    for (const [carrots, after] of [[3, 4], [5, 5]] as const) {
      const s = parade(carrots);
      run(s, 60 * 30, () => s.holes.some((h) => h.march === 2 && h.phase === 'up'));
      const i = s.holes.findIndex((h) => h.march === 2);
      s.combo = 0;
      const ev = tapNow(s, i);
      expect(of(ev, 'back')).toEqual([{ type: 'back', hole: i, carrots: after, full: carrots === 5 }]);
      expect(of(ev, 'tickle')[0]!.points).toBe(carrots === 5 ? POINTS.back : POINTS.mole);
      expect(s.carrots).toBe(after);
    }
  });
});

describe('the bot', () => {
  it('taps what would take a carrot first, never a friend, and not before it has had a look', () => {
    const s = garden();
    put(s, 0, 'friend'); put(s, 1, 'mole', 300); put(s, 2, 'quick', 100); put(s, 3, 'sun', 50);
    botMove(s);
    expect(s.taps).toEqual([]);
    run(s, SHARP.react);
    botMove(s);
    expect(s.taps).toEqual([2]);
    botMove(s);
    expect(s.taps).toEqual([2]);
    tick(s);
    botMove(s);
    expect(s.taps).toEqual([]);
    run(s, SHARP.every);
    botMove(s);
    expect(s.taps).toEqual([1]);
    run(s, SHARP.every + 1);
    botMove(s);
    expect(s.taps).toEqual([3]);
    run(s, 400, () => { botMove(s); return false; });
    expect(s.oops).toBe(0);
    expect(s.holes[0]!.kind).toBeNull();
    expect(SMALL.react).toBeGreaterThan(SHARP.react * 4);
  });
});

describe('two gardens at once', () => {
  /** What comes in 40 seconds: the step, the kind and the burrow of each thing that stirs. */
  const course = (pace: 'calm' | 'classic' | 'turbo', shared: boolean, play: (s: GameState) => void) => {
    const s = createGame({ ...configForEndless(pace, 4711), shared });
    const came: { step: number; kind: Kind; hole: number }[] = [];
    while (s.step < 40 * 60 && s.status === 'playing') {
      play(s);
      for (const e of tick(s)) if (e.type === 'tell') came.push({ step: s.step, kind: s.holes[e.hole]!.kind!, hole: e.hole });
    }
    return came;
  };
  it.each(['calm', 'classic', 'turbo'] as const)('a quick child and a slow one have the same things come at the same moments, nearly all in the same burrows: %s', (pace) => {
    const [quick, slow] = [course(pace, true, (s) => botMove(s, SHARP)), course(pace, true, (s) => botMove(s, SMALL))];
    expect(quick.length).toBeGreaterThan(15);
    const twin = quick.map((a) => slow.find((b) => b.kind === a.kind && Math.abs(a.step - b.step) < 45));
    expect(twin.filter(Boolean).length / quick.length).toBeGreaterThan(0.85);
    expect(twin.filter((b, i) => b?.hole === quick[i]!.hole).length / quick.length).toBeGreaterThan(0.75);
  });
  it('the waves and their parade keep one time for both, whatever either does', () => {
    const clock = (play: (s: GameState) => void) => {
      const s = createGame({ ...configForEndless('turbo', 9), shared: true });
      const seen: string[] = [];
      while (s.wave < 5) { play(s); for (const e of tick(s)) if (e.type === 'wave' || e.type === 'parade') seen.push(`${e.type} ${s.step}`); }
      return seen;
    };
    const quick = clock((s) => botMove(s));
    expect(quick).toHaveLength(5);
    expect(clock(() => {})).toEqual(quick);
  });
  it('carrots all gone are planted anew, friends tapped are forgiven, and nobody is out', () => {
    const s = createGame({ ...configForEndless('turbo', 3), shared: true });
    let replants = 0;
    while (s.step < 180 * 60) {
      for (let i = 0; i < s.holes.length; i++) if (s.holes[i]!.kind === 'friend') tapAt(s, i);
      for (const e of tick(s)) if (e.type === 'replant') { replants++; expect(s.carrots).toBe(s.cfg.carrots); }
      expect(s.carrots).toBeGreaterThan(0);
    }
    expect(replants).toBeGreaterThan(2);
    expect(s.mistakes).toBeGreaterThan(s.stolen);
    expect(s.status).toBe('playing');
  });
  it('and one child alone loses a garden as ever', () => {
    const s = createGame(configForEndless('turbo', 3));
    while (s.status === 'playing' && s.step < 60 * 60) tick(s);
    expect(s).toMatchObject({ status: 'lost', cause: 'carrots', carrots: 0 });
  });
});
