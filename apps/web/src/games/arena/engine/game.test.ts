import { describe, expect, it } from 'vitest';
import { LOG_SPOTS, MOVES, START, maxBalance, maxBreath } from './data';
import { callFor, canUse, chanceOf, choose, createGame, endsBy, equip, gap, ground, nudgeOf, restOf, tick, turnsLeft, weary, whyNot, wobbly } from './game';
import { LEVELS, configFromLevel, limitOf } from './levels';
import { EMPTY_SAVE, cornerOf } from './save';
import { adventureStars, goalProgress, outcomeOf, xpFor } from './scoring';
import { bestMove } from './bot';
import { carelessPicker } from './sim';
import type { Action, Corner, GameConfig, GameEvent, GameState, MoveId, Stats, Twist } from './types';

const FAST = { act: 1, think: 1, end: 1 } as const;
const look = { animal: 0, palette: 0, pattern: 0, hat: 0, gear: [-1, -1, -1, -1, -1, -1] };
const corner = (stats: number[]): Corner => ({ stats: stats as unknown as Stats, look });
const ALL: MoveId[] = ['fwd', 'back', 'hop', 'tap', 'push', 'shove', 'brace', 'cheer', 'rest'];

function config(over: Partial<GameConfig> = {}): GameConfig {
  return {
    mode: 'adventure', levelId: 'u2-1', seed: 7, stage: 9, league: 2, match: 1, boss: false,
    player: corner([6, 6, 6, 6, 6, 6]), rival: { ...corner([5, 5, 5, 5, 5, 5]), personality: 'careful', wit: 0, sig: -1 },
    moves: ALL, par: 14, limit: 42, support: 0, pace: FAST, ...over,
  };
}
/** The child's move made and shown, up to its next turn (or the match's end); what the move did is returned. */
function play(s: GameState, move: MoveId): Action {
  expect(choose(s, move)).toBe(true);
  tick(s);
  const a = { ...s.last };
  for (let i = 0; i < 50; i++) { tick(s); if (s.status !== 'playing' || (s.phase === 'choose' && s.turn === 0)) break; }
  return a;
}
/** The rival with no breath to nudge with: it can only step, rest or brace. */
function still(s: GameState): void { s.side[1].breath = 0; s.side[1].maxBreath = 0; }

describe('what is different about a match', () => {
  const plain = createGame(config());
  const alike = (twist: Twist): GameState => createGame(config({ twists: [twist] }));

  it('the two start at the ends or side by side, and keep it when the camp changes the champion', () => {
    for (const [twist, at] of [['far', [1, 7]], ['near', [4, 5]]] as const) {
      const s = alike(twist);
      expect(s.side.map((c) => c.pos)).toEqual(at);
      equip(s, corner([9, 9, 9, 9, 9, 9]), 0);
      expect(s.side.map((c) => c.pos)).toEqual(at);
    }
  });

  it('out of breath and cheered on are for both alike', () => {
    for (const c of alike('tired').side) expect(c.breath).toBe(Math.ceil(c.maxBreath / 2));
    expect(alike('spur').side.map((c) => c.pumped)).toEqual([true, true]);
    expect(plain.side.map((c) => c.pumped)).toEqual([false, false]);
  });

  it('a merry crowd helps every cheer, fresh air doubles every rest', () => {
    for (const who of [0, 1] as const) {
      const loud = alike('loud');
      const quiet = createGame(config());
      loud.side[who].balance = quiet.side[who].balance = 5;
      expect(chanceOf(loud, who, 'cheer')).toBeGreaterThan(chanceOf(quiet, who, 'cheer') + 15);
      expect(restOf(alike('air'), who)).toBe(2 * restOf(plain, who));
    }
    const s = alike('air');
    s.side[0].breath = 0;
    expect(play(s, 'rest').gain).toBe(Math.min(s.side[0].maxBreath, restOf(s, 0)));
  });

  it('on a wet log a nudge moves one spot more, but the water never ends a match by itself', () => {
    for (const who of [0, 1] as const) for (let room = 0; room < 6; room++) {
      const dry = createGame(config());
      const wet = alike('wet');
      for (const s of [dry, wet]) { s.side[who === 0 ? 1 : 0].pos = who === 0 ? LOG_SPOTS - 1 - room : room; s.side[who === 0 ? 1 : 0].balance = Math.ceil(s.side[who === 0 ? 1 : 0].maxBalance / 2); }
      const [a, b] = [nudgeOf(dry, who, 'shove').shift, nudgeOf(wet, who, 'shove').shift];
      expect(a).toBeGreaterThan(0);
      expect(b).toBe(a < room ? a + 1 : a);
      expect(endsBy(wet, who, 'shove')).toBe(endsBy(dry, who, 'shove'));
    }
  });
});

describe('the log', () => {
  it('starts with both in their places, whole, and the quicker one first', () => {
    const s = createGame(config());
    expect([s.side[0].pos, s.side[1].pos]).toEqual([START[0], START[1]]);
    expect(s.side[0].balance).toBe(maxBalance(s.side[0].stats));
    expect(s.side[0].breath).toBe(maxBreath(s.side[0].stats));
    expect(s.turn).toBe(0);
    expect(createGame(config({ rival: { ...corner([5, 9, 5, 5, 5, 5]), personality: 'bold', wit: 0, sig: -1 } })).turn).toBe(1);
  });

  it('a step, a hop and a step back move one, two and one spot, and never through the rival or off the log', () => {
    const s = createGame(config());
    still(s);
    expect(whyNot(s, 0, 'hop')).toBe('near');
    play(s, 'back');
    s.side[1].pos = START[1];
    expect(s.side[0].pos).toBe(START[0] - 1);
    expect(canUse(s, 0, 'hop')).toBe(true);
    const breath = s.side[0].breath;
    expect(play(s, 'hop').to[0]).toBe(START[0] + 1);
    s.side[1].pos = s.side[0].pos + 1;
    expect(s.side[0].breath).toBe(breath - MOVES.hop.cost);
    expect(whyNot(s, 0, 'fwd')).toBe('near');
    s.side[0].pos = 0; s.side[1].pos = 1;
    expect(whyNot(s, 0, 'back')).toBe('edge');
  });

  it('says why a move cannot be made: too far, no breath, not opened yet', () => {
    const s = createGame(config({ moves: ['fwd', 'push', 'rest'] }));
    expect(whyNot(s, 0, 'push')).toBe('far');
    expect(whyNot(s, 0, 'tap')).toBe('none');
    s.side[1].pos = s.side[0].pos + 1;
    expect(whyNot(s, 0, 'push')).toBeNull();
    s.side[0].breath = 1;
    expect(whyNot(s, 0, 'push')).toBe('breath');
    expect(choose(s, 'push')).toBe(false);
  });

  it('a push that lands takes balance and breath, moves the rival a spot once it no longer stands firm, and its maker follows', () => {
    const s = createGame(config({ support: 3, player: corner([6, 6, 30, 6, 6, 6]) }));
    still(s);
    s.side[1].pos = s.side[0].pos + 1;
    s.side[1].balance = Math.floor(s.side[1].maxBalance * 0.6);
    const n = nudgeOf(s, 0, 'push');
    expect(n.shift).toBe(1);
    const before = { bal: s.side[1].balance, pos: s.side[1].pos, breath: s.side[0].breath };
    const a = play(s, 'push');
    expect(a.chance).toBe(95);
    expect(a.ok).toBe(true);
    expect(a.force).toBe(n.force);
    expect(a.to).toEqual([before.pos, before.pos + 1]);
    expect(s.side[1].balance).toBe(before.bal - n.force);
    expect(s.side[0].breath).toBe(before.breath - MOVES.push.cost);
  });

  it('one that stands firm is moved a spot less, one that wobbles a spot more, one with no balance two more; a brace halves it', () => {
    const s = createGame(config());
    s.side[1].pos = s.side[0].pos + 1;
    expect(nudgeOf(s, 0, 'push').shift).toBe(0);
    expect(nudgeOf(s, 0, 'shove').shift).toBe(1);
    s.side[1].balance = Math.floor(s.side[1].maxBalance * 0.5);
    expect(nudgeOf(s, 0, 'tap').shift).toBe(0);
    expect(nudgeOf(s, 0, 'push').shift).toBe(1);
    s.side[1].balance = Math.floor(s.side[1].maxBalance * 0.36);
    expect(wobbly(s.side[1])).toBe(false);
    expect(nudgeOf(s, 0, 'push').shift).toBe(2);
    const open = nudgeOf(s, 0, 'shove');
    s.side[1].braced = true;
    const shut = nudgeOf(s, 0, 'shove');
    expect(shut.force).toBe(Math.ceil(open.force / 2));
    expect(shut.shift).toBeLessThan(open.shift);
    s.side[1].braced = false;
    s.side[1].balance = 1;
    expect(nudgeOf(s, 0, 'tap').shift).toBe(2);
  });

  it('a rest gives breath back, a brace balance, and neither more than there is room for', () => {
    const s = createGame(config());
    still(s);
    s.side[0].breath = 2;
    play(s, 'rest');
    expect(s.side[0].breath).toBeGreaterThan(2);
    s.side[0].balance = 10;
    play(s, 'brace');
    expect(s.side[0].balance).toBeGreaterThan(10);
    s.side[0].balance = s.side[0].maxBalance;
    s.side[0].breath = s.side[0].maxBreath;
    play(s, 'rest');
    play(s, 'brace');
    expect(s.side[0].balance).toBe(s.side[0].maxBalance);
    expect(s.side[0].breath).toBe(s.side[0].maxBreath);
  });

  it('a big shove that misses makes its maker stumble', () => {
    // a rival far quicker than the child's skill: the shove has its lowest chance
    const s = createGame(config({ rival: { ...corner([5, 1, 5, 5, 5, 5]), personality: 'careful', wit: 0, sig: -1 }, player: corner([6, 6, 1, 6, 6, 6]) }));
    for (let seed = 1; seed < 40; seed++) {
      const t = createGame({ ...s.cfg, seed });
      still(t);
      t.side[1].stats = [5, 90, 5, 5, 5, 5] as unknown as Stats;
      const a = play(t, 'shove');
      if (!a.ok) {
        expect(a.chance).toBe(5);
        expect(a.slip).toBeGreaterThan(0);
        expect(t.side[0].balance).toBe(t.side[0].maxBalance - a.slip);
        return;
      }
    }
    throw new Error('no shove missed in 40 seeds');
  });
});

describe('how a match ends', () => {
  it('pushed past the end of the log the rival goes into the pond, and the match is won after the splash', () => {
    const s = createGame(config({ support: 3, player: corner([20, 6, 60, 6, 6, 6]) }));
    s.side[1].pos = LOG_SPOTS - 1; s.side[0].pos = LOG_SPOTS - 2;
    s.side[1].balance = 1;
    for (let i = 0; i < 12 && s.status === 'playing'; i++) play(s, 'tap');
    expect(s.status).toBe('won');
    expect(s.out).toEqual({ who: 1, cause: 'pond' });
    expect(adventureStars(s)).toBe(3);
    expect(outcomeOf(s)).toMatchObject({ won: true, stars: 3, levelId: 'u2-1' });
    expect(xpFor(s, 3)).toBe(25);
  });

  it('a nudge that takes the last breath of one that wobbles makes it sit down and wave its flag, and the key says so before', () => {
    const s = createGame(config({ support: 3, player: corner([6, 6, 60, 6, 6, 6]) }));
    still(s);
    const you = s.side[1];
    s.side[0].pos = 3; you.pos = 4;
    // firm: out of breath or not, it stays in the match
    you.breath = 1;
    expect(endsBy(s, 0, 'tap')).toBeNull();
    // wobbling with breath to spare: not yet
    you.balance = Math.floor(you.maxBalance * 0.2); you.breath = 6;
    expect(weary(you)).toBe(false);
    expect(endsBy(s, 0, 'tap')).toBeNull();
    // wobbling with its last three: a tap (3 breath) does it, a push (1) does not
    you.breath = 3;
    expect(weary(you)).toBe(true);
    expect(endsBy(s, 0, 'tap')).toBe('flag');
    expect(endsBy(s, 0, 'push')).toBeNull();
    expect(endsBy(s, 0, 'rest')).toBeNull();
    // at the end of the log the same tap is a splash
    you.pos = LOG_SPOTS - 1; s.side[0].pos = LOG_SPOTS - 2;
    expect(endsBy(s, 0, 'tap')).toBe('pond');
    s.side[0].pos = 3; you.pos = 4;
    for (let i = 0; i < 12 && s.status === 'playing'; i++) { you.breath = Math.min(you.breath, 3); play(s, 'tap'); }
    expect(s.status).toBe('won');
    expect(s.out?.cause).toBe('flag');
  });

  it('the child can lose too: the status stays "playing" while the ending is shown, then says so', () => {
    const s = createGame(config({ rival: { ...corner([40, 40, 60, 40, 40, 5]), personality: 'bold', wit: 1, sig: -1 }, pace: { act: 3, think: 1, end: 5 } }));
    s.side[0].pos = 0; s.side[1].pos = 1; s.side[0].balance = 1;
    let ending = 0;
    for (let i = 0; i < 4000 && s.status === 'playing'; i++) {
      if (s.phase === 'choose' && s.turn === 0 && !s.pick) choose(s, 'rest');
      tick(s);
      if (s.phase === 'end') ending++;
    }
    expect(s.status).toBe('lost');
    expect(ending).toBeGreaterThanOrEqual(4);
    expect(adventureStars(s)).toBe(0);
    expect(outcomeOf(s)).toMatchObject({ won: false, stars: 0, xp: 0, cause: 'pond' });
  });

  it('the second star goes when the balance falls under a third, the third when the turns run past the count', () => {
    const s = createGame(config());
    s.status = 'won';
    expect(adventureStars(s)).toBe(3);
    s.steady = false;
    expect(adventureStars(s)).toBe(2);
    s.turns = s.cfg.par + 1;
    expect(adventureStars(s)).toBe(1);
  });

  it('the bar counts the turns towards the whistle, and stands full once the match is won', () => {
    const s = createGame(config());
    s.turns = 5;
    expect(goalProgress(s)).toEqual({ value: 5, max: s.cfg.limit });
    s.status = 'lost';
    expect(goalProgress(s)).toEqual({ value: 5, max: s.cfg.limit });
    s.status = 'won';
    expect(goalProgress(s)).toEqual({ value: 5, max: 5 });
  });
});

describe('the chances shown are the chances drawn', () => {
  it.each(['tap', 'push', 'shove', 'cheer'] as const)('%s lands as often as its button says', (move) => {
    let shown = 0;
    let landed = 0;
    const N = 4000;
    for (let seed = 1; seed <= N; seed++) {
      const s = createGame(config({ seed: seed * 2654435761 }));
      s.side[1].pos = s.side[0].pos + 1;
      shown = chanceOf(s, 0, move);
      choose(s, move);
      tick(s);
      if (s.last.ok) landed++;
      expect(s.last.chance).toBe(shown);
    }
    expect(shown).toBeGreaterThan(5);
    expect(shown).toBeLessThan(95);
    expect(Math.abs((100 * landed) / N - shown)).toBeLessThan(2.5);
  });

  it('skill against agility, a cheer, a fluster and the crowd each move the number as they say', () => {
    const s = createGame(config());
    s.side[1].pos = s.side[0].pos + 1;
    const plain = chanceOf(s, 0, 'push');
    s.side[0].pumped = true;
    expect(chanceOf(s, 0, 'push')).toBe(plain + 20);
    s.side[0].pumped = false; s.side[0].flustered = true;
    expect(chanceOf(s, 0, 'push')).toBe(plain - 25);
    s.side[0].flustered = false;
    expect(chanceOf(createGame(config({ support: 2 })), 0, 'push')).toBe(plain + 16);
    expect(chanceOf(createGame(config({ player: corner([6, 6, 12, 6, 6, 6]) })), 0, 'push')).toBeGreaterThan(plain);
    expect(chanceOf(s, 0, 'rest')).toBe(100);
    for (const st of [1, 500]) {
      const c = chanceOf(createGame(config({ player: corner([6, 6, st, 6, 6, 6]) })), 0, 'tap');
      expect(c).toBeGreaterThanOrEqual(5);
      expect(c).toBeLessThanOrEqual(95);
    }
  });
});

describe('the same seed and the same choices', () => {
  it('give the same match, move for move', () => {
    const run = (seed: number): string => {
      const level = LEVELS[20]!;
      const s = createGame(configFromLevel(level, cornerOf(EMPTY_SAVE), seed, 0, FAST));
      const log: string[] = [];
      for (let i = 0; i < 20_000 && s.status === 'playing'; i++) {
        if (s.phase === 'choose' && s.turn === 0 && !s.pick) choose(s, bestMove(s));
        for (const e of tick(s)) if (e.type === 'act') log.push(`${e.a.who}${e.a.move}${e.a.ok ? '+' : '-'}${e.a.to.join()}`);
      }
      return `${s.status}:${log.join(' ')}`;
    };
    expect(run(11)).toBe(run(11));
    expect(run(11)).not.toBe(run(12));
  });

  it('a rival always makes a move it can make, whatever its manner and however the match stands', () => {
    for (const level of LEVELS.filter((_, i) => i % 5 === 0)) {
      for (let seed = 1; seed <= 4; seed++) {
        const s = createGame(configFromLevel(level, cornerOf(EMPTY_SAVE), seed, 0, FAST));
        for (let i = 0; i < 3000 && s.status === 'playing'; i++) {
          if (s.phase === 'choose' && s.turn === 0 && !s.pick && !choose(s, (['rest', 'brace', 'fwd', 'tap'] as const)[i % 4]!)) choose(s, 'rest');
          tick(s);
          expect(s.side[0].breath).toBeGreaterThanOrEqual(0);
          expect(s.side[1].breath).toBeGreaterThanOrEqual(0);
          expect(gap(s)).toBeGreaterThanOrEqual(s.out ? -99 : 1);
        }
        expect(s.status).not.toBe('playing');
      }
    }
  });
});

describe('the referee’s call', () => {
  /** A match played by a list of the child's moves (the last repeats), with every event kept. */
  function run(cfg: GameConfig, moves: readonly MoveId[], prepare?: (s: GameState) => void): { s: GameState; events: GameEvent[] } {
    const s = createGame(cfg);
    prepare?.(s);
    const events: GameEvent[] = [];
    let k = 0;
    for (let i = 0; i < 5000 && s.status === 'playing'; i++) {
      if (s.phase === 'choose' && s.turn === 0 && !s.pick) {
        const want = moves[Math.min(k, moves.length - 1)]!;
        if (!choose(s, want)) choose(s, 'rest');
        k++;
      }
      for (const e of tick(s)) events.push(e.type === 'act' ? { type: 'act', a: { ...e.a, from: [...e.a.from], to: [...e.a.to] } } : { ...e });
    }
    return { s, events };
  }
  /** A rival that can only step, rest or brace, and never comes forward by plan. */
  const tame = (s: GameState): void => { s.side[1].breath = 0; s.side[1].maxBreath = 0; };

  it('every match has a length: twice its par and twenty turns more, the same number for both', () => {
    for (const level of LEVELS) {
      expect(limitOf(level.par)).toBe(2 * level.par + 20);
      expect(configFromLevel(level, cornerOf(EMPTY_SAVE), 1).limit).toBe(2 * level.par + 20);
    }
    const s = createGame(config({ limit: 5 }));
    expect(turnsLeft(s)).toBe(5);
    expect(goalProgress(s)).toEqual({ value: 0, max: 5 });
  });

  it('goes to the one standing farther forward, then to the one with more balance, then to the child’s champion', () => {
    const s = createGame(config());
    // both at their starts: as far forward as each other, as whole as each other (the child is a little stronger here)
    expect(ground(s, 0)).toBe(ground(s, 1));
    s.side[1].balance = s.side[0].balance;
    expect(callFor(s)).toEqual({ winner: 0, by: 'tie' });
    s.side[1].balance = s.side[0].balance + 1;
    expect(callFor(s)).toEqual({ winner: 1, by: 'balance' });
    s.side[0].balance += 5;
    expect(callFor(s)).toEqual({ winner: 0, by: 'balance' });
    // ground comes before balance, whoever has more of that
    s.side[0].pos = START[0] + 1;
    s.side[0].balance = 1;
    expect(callFor(s)).toEqual({ winner: 0, by: 'ground' });
    s.side[0].pos = START[0] - 1;
    s.side[0].balance = 999;
    expect(callFor(s)).toEqual({ winner: 1, by: 'ground' });
    s.side[0].pos = 2; s.side[1].pos = 6;
    expect(ground(s, 0)).toBe(2);
    expect(ground(s, 1)).toBe(2);
  });

  it('ends the match after the last turn of each: announced with three turns left and at the last, then called', () => {
    const { s, events } = run(config({ limit: 6 }), ['fwd', 'rest'], tame);
    // the child stepped forward once and then only rested; the rival could not nudge
    expect(s.turns).toBe(6);
    expect(s.last.n).toBe(12);
    expect(events.filter((e) => e.type === 'soon').map((e) => (e.type === 'soon' ? e.left : 0))).toEqual([3, 1]);
    const call = events.find((e) => e.type === 'call');
    expect(call).toBeDefined();
    expect(s.out?.cause).toBe('call');
    const winner = call && call.type === 'call' ? call.winner : -1;
    expect(s.status).toBe(winner === 0 ? 'won' : 'lost');
    expect(s.out?.who).toBe(winner === 0 ? 1 : 0);
    // the winner is the one the rule names, from where the two stand at the end
    const g = ground(s, 0) - ground(s, 1);
    const b = s.side[0].balance - s.side[1].balance;
    expect(winner).toBe(g !== 0 ? (g > 0 ? 0 : 1) : b >= 0 ? 0 : 1);
    expect(events.at(-1)).toEqual({ type: s.status, cause: 'call' });
    // nothing more happens once it is called
    expect(tick(s)).toHaveLength(0);
  });

  it('a match the child wins by the call has one star, however steady and quick it was; one it loses says so', () => {
    const won = run(config({ limit: 4, par: 14 }), ['fwd', 'rest'], (s) => { tame(s); s.side[1].pos = 7; }).s;
    expect(won.status).toBe('won');
    expect(won.out).toEqual({ who: 1, cause: 'call' });
    expect(won.call).toBe('ground');
    expect(won.steady).toBe(true);
    expect(won.turns).toBeLessThanOrEqual(won.cfg.par);
    expect(adventureStars(won)).toBe(1);
    // (steady as it was, the card has a rule to name: the match was not won within its turns)
    expect(outcomeOf(won)).toMatchObject({ won: true, stars: 1, kept: [true, false] });
    const lost = run(config({ limit: 4 }), ['back', 'rest'], tame).s;
    expect(lost.status).toBe('lost');
    expect(lost.call).toBe('ground');
    expect(adventureStars(lost)).toBe(0);
    expect(outcomeOf(lost)).toMatchObject({ won: false, stars: 0, cause: 'call' });
  });

  it('the same seed and the same choices give the same call, event for event', () => {
    for (const level of [LEVELS[3]!, LEVELS[31]!, LEVELS[95]!]) {
      const cfg = (): GameConfig => ({ ...configFromLevel(level, { stats: level.rival.stats, look }, 99, 0, FAST), limit: 9 });
      const moves: MoveId[] = ['fwd', 'tap', 'brace', 'rest', 'push', 'cheer', 'back', 'rest', 'tap'];
      const a = run(cfg(), moves);
      const b = run(cfg(), moves);
      expect(JSON.stringify(b.events)).toBe(JSON.stringify(a.events));
      expect(JSON.stringify({ ...b.s, cfg: 0 })).toBe(JSON.stringify({ ...a.s, cfg: 0 }));
      expect(a.s.status).not.toBe('playing');
      expect(a.s.turns).toBeLessThanOrEqual(9);
    }
  });

  it('no match runs past its length, whoever plays it and however evenly matched the two are', () => {
    let called = 0;
    for (const level of LEVELS.filter((_, i) => i % 4 === 3)) {
      for (let seed = 1; seed <= 3; seed++) {
        // a champion exactly as strong as its rival: the matches that used to run on
        // (with the child's own move, and without it: that makes a match shorter, D-285)
        for (const own of level.own === undefined ? [undefined] : [level.own, undefined]) {
          const s = createGame({ ...configFromLevel(level, { stats: level.rival.stats, look }, seed, 0, FAST), own });
          const pick = seed === 3 ? carelessPicker(seed) : bestMove;
          let steps = 0;
          for (; steps < 20_000 && s.status === 'playing'; steps++) {
            if (s.phase === 'choose' && s.turn === 0 && !s.pick && !choose(s, pick(s))) choose(s, 'rest');
            tick(s);
          }
          expect(s.status).not.toBe('playing');
          expect(s.turns).toBeLessThanOrEqual(s.cfg.limit);
          expect(s.last.n).toBeLessThanOrEqual(2 * s.cfg.limit);
          if (s.out?.cause === 'call') called++;
        }
      }
    }
    // (some of these do go the whole length: the rule is met, not only allowed for)
    expect(called).toBeGreaterThan(0);
  });
});
