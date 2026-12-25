import { hashString } from '../../kit/rng';
import { heroPower } from './data';
import { setLineup } from './game';
import type { Difficulty, GameConfig, GameState, LevelDef, TeamConfig } from './types';

/** The team a run has when nothing is kept yet: the first three friends at level 1. */
export const BASE_TEAM: TeamConfig = {
  level: 1, gear: [0, 0, 0, 0, 0], talents: [], roster: [{ id: 'tup', stars: 1 }, { id: 'martinel', stars: 1 }, { id: 'ilinca', stars: 1 }],
  lineup: ['', '', '', '', '', '', '', '', ''],
};

/**
 * A stage's run with the team the camp gives. Its seed comes from its id, so a stage plays the same way every time.
 * `gentle`: how much of their strength (the sulk they have and the sulks they give) the Grumps keep after tries not won
 * (save.ts).
 */
export function configFromLevel(def: LevelDef, team: TeamConfig = BASE_TEAM, seed = hashString(def.id), gentle = 1): GameConfig {
  return {
    mode: 'adventure', levelId: def.id, seed, land: def.unit - 1, team, rivals: def.rivals, rivalK: def.rivalK * gentle, sulkK: def.sulkK, ...(def.heft && { heft: def.heft }), boss: def.bossId,
    clockSec: def.clockSec, parSec: def.parSec, ...(def.great ? { great: true } : {}), ...(def.lead && { lead: def.lead }),
  };
}

/** The Cloud Tower: how strong its first floor is beside the team, how fast it climbs, the rest every fifth floor gives, each floor's clock. */
export const ENDLESS: Record<Difficulty, { base: number; climb: number; rest: number; clockSec: number; starsAt: readonly [number, number, number] }> = {
  calm: { base: 0.8, climb: 1.09, rest: 0.5, clockSec: 120, starsAt: [500, 1300, 2300] },
  classic: { base: 0.95, climb: 1.11, rest: 0.35, clockSec: 105, starsAt: [500, 1200, 2000] },
  turbo: { base: 1.1, climb: 1.14, rest: 0.25, clockSec: 90, starsAt: [400, 900, 1500] },
};

/** How much the team has grown since its first day: the tower's Grumps grow with it, so the climb is as long for a new team as for an old one. */
export function teamGrowth(team: TeamConfig): number {
  let now = 0;
  let then = 0;
  for (const r of team.roster) { now += heroPower(r.id, r.stars, team); then += heroPower(r.id, 1, BASE_TEAM); }
  return then ? now / then : 1;
}

export function configForEndless(difficulty: Difficulty, seed: number, team: TeamConfig = BASE_TEAM): GameConfig {
  const e = ENDLESS[difficulty];
  return {
    mode: 'endless', levelId: `endless-${difficulty}`, difficulty, seed, land: 9, team, rivals: null, rivalK: e.base * teamGrowth(team), sulkK: 2, boss: 0,
    clockSec: e.clockSec, parSec: 0, climb: e.climb, rest: e.rest, starsAt: e.starsAt,
  };
}

/** The run waiting behind the start panel takes the team as the camp has it now (a level bought, a hero who joined). */
export function equip(s: GameState, team: TeamConfig): void {
  if (s.stage !== 'place') return;
  s.cfg = { ...s.cfg, team, ...(s.cfg.mode === 'endless' ? { rivalK: (s.cfg.rivalK / teamGrowth(s.cfg.team)) * teamGrowth(team) } : {}) };
  setLineup(s, team.lineup);
}
