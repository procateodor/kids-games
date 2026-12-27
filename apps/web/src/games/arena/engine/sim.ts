import { rand, type HasRng } from '../../kit/rng';
import { GEAR, HATS, TIERS, power } from './data';
import { bestMove } from './bot';
import { canUse, chanceOf, choose, createGame, endsBy, gap, nudgeOf, tick } from './game';
import { configFromLevel, type LevelDef } from './levels';
import { applyRewards, cornerOf, fullStats, suggestPoints, supportFor, whyNotBuy, type Save } from './save';
import { buyGear, buyHat, whyNotHat } from './shop';
import { adventureStars } from './scoring';
import type { GameState, MoveId } from './types';

/**
 * The simulated players (D-199): they play a match with the champion a save gives and spend in the camp by a plain
 * rule. The balance tests play the whole road with them; nothing here is part of the game itself.
 */

export type Picker = (s: GameState) => MoveId;
const FAST = { act: 1, think: 1, end: 1 } as const;

/** A match played to its end by a picker (it is over long before the step limit). */
export function playMatch(level: LevelDef, save: Save, seed: number, pick: Picker = bestMove, support = supportFor(save, level.stage)): GameState {
  const s = createGame(configFromLevel(level, cornerOf(save), seed, support, FAST));
  for (let i = 0; i < 20_000 && s.status === 'playing'; i++) {
    if (s.phase === 'choose' && s.turn === 0 && !s.pick) choose(s, pick(s));
    tick(s);
  }
  return s;
}

/**
 * A careless child: it never reads the chances. Beside the rival it presses one of the nudges it has the breath for
 * (the big ones as gladly as the small), rests only when it can do nothing else, never braces and seldom cheers.
 */
export function carelessPicker(seed: number): Picker {
  const dice: HasRng = { rng: seed >>> 0 };
  return (s) => {
    const ok = (m: MoveId): boolean => s.cfg.moves.includes(m) && canUse(s, 0, m);
    // (its own move, as soon as it sees that it is there)
    if (canUse(s, 0, 'own') && rand(dice) < 0.7) return 'own';
    const r = rand(dice);
    if (gap(s) === 1 || (gap(s) === 2 && r < 0.3)) {
      const nudges = (['shove', 'push', 'tap'] as const).filter(ok);
      if (nudges.length) return nudges[Math.floor(rand(dice) * nudges.length)]!;
      return 'rest';
    }
    if (r > 0.92 && ok('cheer')) return 'cheer';
    if (r > 0.75 && ok('hop')) return 'hop';
    return ok('fwd') ? 'fwd' : 'rest';
  };
}

/**
 * A child who plans for the white flag: it reads the blue pips. It rests before its own run out, braces before it
 * wobbles, pushes while the rival still stands firm and tickles its breath away after that.
 */
export const patientPicker: Picker = (s) => {
  const ok = (m: MoveId): boolean => s.cfg.moves.includes(m) && canUse(s, 0, m);
  const me = s.side[0];
  const you = s.side[1];
  // (its own move too is kept for the flag: a rival sent flying gets its breath back meanwhile)
  if (canUse(s, 0, 'own') && endsBy(s, 0, 'own') === 'flag') return 'own';
  if (gap(s) > 1) return me.breath < me.maxBreath * 0.5 ? 'rest' : me.balance < me.maxBalance * 0.5 && ok('brace') ? 'brace' : ok('fwd') ? 'fwd' : 'rest';
  const last = (['tap', 'push'] as const).filter((m) => ok(m) && endsBy(s, 0, m)).sort((a, b) => chanceOf(s, 0, b) - chanceOf(s, 0, a))[0];
  if (last) return last;
  if (me.breath <= 2) return 'rest';
  if (me.balance < me.maxBalance * 0.45 && ok('brace')) return 'brace';
  if (you.balance >= you.maxBalance / 3 && ok('push') && me.breath > 4) return 'push';
  return ok('tap') ? 'tap' : ok('push') ? 'push' : 'rest';
};

/** A child who keeps its own move (D-285) for when it does the most: the end of the log, or three spots after a cheer that worked. The rest as the patient one. */
export const keeperPicker: Picker = (s) => (canUse(s, 0, 'own') && (endsBy(s, 0, 'own') || nudgeOf(s, 0, 'own').shift >= 3) ? 'own' : patientPicker(s));

/** The camp's rule: place the points as suggested, then buy the best thing that can be paid for, for the barest slot first, and a hat when the shelf is bought out. */
export function spend(save: Save): Save {
  let next = suggestPoints(save);
  for (;;) {
    let pick = -1;
    for (const g of GEAR) {
      if (whyNotBuy(next, g) || g.tier <= next.wear[g.slot]!) continue;
      const p = pick < 0 ? null : GEAR[pick]!;
      // the barest slot first; in a slot, the best that can be paid for
      if (!p || next.wear[g.slot]! < next.wear[p.slot]! || (g.slot === p.slot && g.tier > p.tier)) pick = g.id;
    }
    // (a hat when no thing of the shelf is being saved up for)
    const saving = GEAR.some((g) => whyNotBuy(next, g) === 'coins' && g.tier > next.wear[g.slot]!);
    const hat = pick < 0 && !saving ? HATS.find((h) => whyNotHat(next, h) === null) : undefined;
    const bought = pick >= 0 ? buyGear(next, pick) : hat ? buyHat(next, hat.id) : null;
    if (!bought) return next;
    next = bought;
  }
}

/** The save after a match played: what it gave is added and spent. */
export function after(save: Save, level: LevelDef, s: GameState): Save {
  return spend(applyRewards(save, { stage: level.stage, boss: level.boss, won: s.status === 'won', stars: adventureStars(s) }).save);
}

/** A champion's worth in one number, for the balance table. */
export const powerOf = (save: Save): number => power(fullStats(save));
export const gearOf = (save: Save): number => save.wear.reduce((a, t) => a + (t + 1), 0) / (6 * TIERS);
