import { describe, expect, it } from 'vitest';
import { LOG_SPOTS, MOVES, START, maxBalance, maxBreath } from './data';
import { canUse, chanceOf, choose, createGame, gap, nudgeOf, spent, tick, whyNot, wobbly } from './game';
import { LEVELS, configFromLevel } from './levels';
import { EMPTY_SAVE, cornerOf } from './save';
import { adventureStars, goalProgress, outcomeOf, xpFor } from './scoring';
import { bestMove } from './bot';
import type { Action, Corner, GameConfig, GameState, MoveId, Stats } from './types';

const FAST = { act: 1, think: 1, end: 1 } as const;
const look = { animal: 0, palette: 0, pattern: 0, hat: 0, gear: [-1, -1, -1, -1, -1, -1] };
const corner = (stats: number[]): Corner => ({ stats: stats as unknown as Stats, look });
const ALL: MoveId[] = ['fwd', 'back', 'hop', 'tap', 'push', 'shove', 'brace', 'cheer', 'rest'];

function config(over: Partial<GameConfig> = {}): GameConfig {
  return {
    mode: 'adventure', levelId: 'u2-1', seed: 7, stage: 9, league: 2, match: 1, boss: false,
    player: corner([6, 6, 6, 6, 6, 6]), rival: { ...corner([5, 5, 5, 5, 5, 5]), personality: 'careful', wit: 0, sig: -1 },
    moves: ALL, par: 14, support: 0, pace: FAST, ...over,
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

  it('one that wobbles with no breath left sits down at the next nudge and waves its flag', () => {
    const s = createGame(config({ support: 3, player: corner([6, 6, 60, 6, 6, 6]) }));
    still(s);
    s.side[1].pos = s.side[0].pos + 1;
    s.side[1].balance = Math.floor(s.side[1].maxBalance * 0.2);
    expect(spent(s.side[1])).toBe(true);
    for (let i = 0; i < 12 && s.status === 'playing'; i++) play(s, 'tap');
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
    expect(goalProgress(s)).toEqual({ value: s.cfg.par, max: s.cfg.par });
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
