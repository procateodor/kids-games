import { hashString } from '../../kit/rng';
import type { Difficulty, GameConfig, LevelDef } from './types';

/** The foundation's width (56% of the field: a phone held upright shows the tower that wide) and the slips a run allows. */
export const WIDTH = 5.6;
export const LIVES = 3;
/** What a unit asks of the hand: how near the middle is perfect, and the points a floor should bring for the second star. */
const UNIT = { 1: { perfect: 0.3, amp: 3.2, worth: 15 }, 2: { perfect: 0.24, amp: 3.6, worth: 17.5 }, 3: { perfect: 0.2, amp: 3.6, worth: 20 } } as const;
/** In the wind fewer planks land on the middle: the second star asks an eighth less there. */
const WINDY = 0.87;
/** A bonus plank's star is won this near the middle, whatever the unit. */
const nearOf = (perfect: number): number => Math.max(0.5, perfect * 2.2);

/**
 * The score the second star asks of a tower of `n` floors: every floor (10 each), about every second drop perfect or
 * a few in a row (more in the later units), and half of the stars on its bonus planks. Rounded to tens.
 */
export function parScore(def: LevelDef): number {
  const n = def.goal[1];
  let bonus = 0;
  for (let i = 0; i < n; i++) if (def.kinds[i % def.kinds.length] === 'b') bonus++;
  return Math.round((n * UNIT[def.unit].worth + bonus * 25) * (def.unit === 3 ? WINDY : 1) / 10) * 10;
}

/** A level's run. Its seed comes from its id, so its gusts come the same way every time. */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  const u = UNIT[def.unit];
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    width: WIDTH,
    start: def.start ?? WIDTH,
    speed: def.speed,
    gain: def.gain ?? 0,
    speedMax: def.speed + 1.5,
    logPace: def.logPace ?? 1,
    amp: def.amp ?? u.amp,
    perfect: u.perfect,
    near: nearOf(u.perfect),
    sides: def.sides ?? 'both',
    lives: LIVES,
    goal: { kind: def.goal[0], n: def.goal[1] },
    plan: { kinds: def.kinds, motions: def.motions },
    mix: null,
    balance: def.balance ?? def.unit > 1,
    wind: def.wind ? { from: 3, ...def.wind } : null,
    par: def.streak ? { kind: 'streak', n: def.streak, slips: def.slips ?? 0 } : { kind: 'score', n: parScore(def), slips: def.slips ?? 0 },
  };
}

type EndlessPart = Pick<GameConfig, 'width' | 'speed' | 'gain' | 'speedMax' | 'perfect' | 'lives' | 'mix' | 'wind' | 'starsAt'>;

/**
 * Endless: one tower, as high as it goes. The pace rises a little with every floor, bonus planks, logs and the other
 * motions join in by height, a landing every ten floors makes the tower wide again; classic and turbo have gusts.
 */
export const ENDLESS: Record<Difficulty, EndlessPart> = {
  calm: { width: WIDTH, speed: 2.8, gain: 0.045, speedMax: 6, perfect: 0.28, lives: 5, mix: { bonus: 3, magnet: 7, log: 16, ease: 8, pause: 22, surge: 34 }, wind: null, starsAt: [250, 800, 1800] },
  classic: { width: WIDTH, speed: 3.4, gain: 0.045, speedMax: 9, perfect: 0.22, lives: 3, mix: { bonus: 3, magnet: 7, log: 12, ease: 6, pause: 16, surge: 26 }, wind: { from: 21, every: 9, push: 0.9 }, starsAt: [300, 1000, 2400] },
  turbo: { width: 5, speed: 4.4, gain: 0.06, speedMax: 11.5, perfect: 0.2, lives: 3, mix: { bonus: 3, magnet: 7, log: 8, ease: 4, pause: 12, surge: 18 }, wind: { from: 11, every: 7, push: 1.1 }, starsAt: [400, 1300, 3000] },
};

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  const e = ENDLESS[difficulty];
  return {
    mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, ...e,
    start: e.width, logPace: 0.85, amp: 3.6, near: nearOf(e.perfect), sides: 'both',
    goal: null, plan: null, balance: true, par: { kind: 'score', n: 0, slips: 0 },
  };
}
