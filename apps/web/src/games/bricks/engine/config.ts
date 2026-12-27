import { hashString } from '../../kit/rng';
import { FLIGHT, POINTS } from './game';
import type { Difficulty, GameConfig, LevelDef } from './types';

/**
 * What a wall is worth with no combo at all: its blocks, and half of its coins (not every coin is caught). The second
 * star asks a third as much again, which a few blocks broken in a row bring.
 */
export function wallWorth(layout: readonly string[]): number {
  let sum = 0;
  for (const row of layout) {
    for (const sign of row) {
      if (sign === '.' || sign === 'S') continue;
      sum += sign === 'T' ? POINTS.tough : sign === '*' ? POINTS.gold + POINTS.coin / 2 : POINTS.plain;
    }
  }
  return sum;
}
export const parScore = (layout: readonly string[]): number => Math.round((wallWorth(layout) * 1.35) / 10) * 10;

/** A level's run. Its seed comes from its id, so a level serves the same way every time. */
export function configFromLevel(def: LevelDef, seed = hashString(def.id)): GameConfig {
  return {
    mode: 'adventure',
    levelId: def.id,
    seed,
    layout: def.layout,
    top: def.top,
    speed: { start: def.speed[0], max: def.speed[1], gain: 0.12 },
    paddle: def.paddle,
    lives: 3,
    powers: ['wide', 'multi', 'slow', 'net'],
    sinkSec: def.sinkSec ?? 0,
    ...(def.bloom ? { bloom: def.bloom, blooms: def.blooms ?? 0 } : {}),
    par: { score: parScore(def.layout), drops: def.drops ?? 0 },
  };
}

/** Endless: wall after wall, each a little faster; turbo's walls come down. */
export const ENDLESS: Record<Difficulty, Pick<GameConfig, 'speed' | 'paddle' | 'lives' | 'powers' | 'sinkSec' | 'starsAt'>> = {
  calm: { speed: { start: 5.4, max: 7.4, gain: 0.08 }, paddle: 2.8, lives: 5, powers: ['wide', 'multi', 'slow', 'net', 'kite'], sinkSec: 0, starsAt: [600, 2000, 5200] },
  classic: { speed: { start: 6.4, max: 9, gain: 0.12 }, paddle: 2.3, lives: 3, powers: ['wide', 'multi', 'slow', 'net', 'kite'], sinkSec: 0, starsAt: [800, 3000, 8000] },
  turbo: { speed: { start: 7.4, max: 10.5, gain: 0.16 }, paddle: 2, lives: 3, powers: ['wide', 'multi', 'net', 'kite'], sinkSec: 18, starsAt: [1000, 4000, 10000] },
};

export function configForEndless(difficulty: Difficulty, seed: number): GameConfig {
  return { mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, layout: null, top: 1, par: { score: 0, drops: 0 }, bloom: FLIGHT, ...ENDLESS[difficulty] };
}
