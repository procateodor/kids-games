import { AFTER_STEPS, HEROES } from './data';
import { bestTeam, canRelease, ready, release, telling, wasted } from './game';
import type { GameState, HeroId, Unit } from './types';

/**
 * A player for the tests and the dev tools' autopilot. On the grid it presses the „best team” key and „Go!”. In the
 * match it does the one thing a player does: it chooses the moment of each special. Those that cheer go at once (but
 * never into nothing); shields and dazzles wait for a Grump to puff up (the shield halves its move, the dazzle stops
 * it); those that restore go right after a told move has landed, or when pep is missing and none is on its way.
 */
const bossOf = (s: GameState): Unit | null => { for (const u of s.units) if (u.side === 1 && u.alive && u.boss >= 0) return u; return null; };

/** The steps until the next telling begins (a boss's, or an ordinary Grump's big move), or a large number. */
function nextTell(s: GameState): number {
  const boss = bossOf(s);
  let n = 9999;
  if (boss && boss.dazeT <= 0) n = boss.timer;
  if (s.bigs.length) n = Math.min(n, s.bigs[0]! - s.step);
  return n;
}

function wants(s: GameState, u: Unit, slot: number): boolean {
  const d = HEROES[u.hero as HeroId];
  const teller = telling(s);
  let seen = 0;
  let missing = 0;
  let low = 1;
  let up = 0;
  let down = 0;
  for (const o of s.units) {
    if (o.side === 1) { if (o.alive && o.hideT <= 0) seen++; continue; }
    if (!o.alive) { down++; continue; }
    up++;
    missing += 1 - o.hp / o.max;
    low = Math.min(low, o.hp / o.max);
  }
  if (!seen) return false;
  // never into nothing
  if (wasted(s, slot)) return false;
  const soon = nextTell(s);
  const after = s.afterAt >= 0 && s.step - s.afterAt <= AFTER_STEPS;
  switch (d.kind) {
    case 'cheer':
      return true;
    case 'restore':
      // right after a told move it gives more; with one on its way it waits, unless someone is about to sit down
      if (after) return missing / Math.max(1, up) > 0.1 || down > 0;
      if ((teller || soon < 360) && low > 0.3 && !down) return false;
      if (u.hero === 'pufi') return down > 0 || low < 0.45;
      return missing / Math.max(1, up) > 0.28 || low < 0.4;
    case 'shield':
      // while a Grump tells: the shield halves its move
      if (teller) return teller.soft === 1 ? teller.tell < 70 : low < 0.5;
      if (soon < 420 && low > 0.3) return false;
      return low < 0.6;
    default:
      // a dazzle while a Grump tells stops its move; with a telling on its way soon it waits
      if (teller) return true;
      return soon > 480;
  }
}

export function botMove(s: GameState): void {
  if (s.status !== 'playing') return;
  if (s.stage === 'place') { bestTeam(s); ready(s); return; }
  if (s.walk > 0 || s.step % 6 !== 0) return;
  for (let slot = 0; slot < s.team.length; slot++) {
    if (!canRelease(s, slot)) continue;
    let u: Unit | undefined;
    for (const o of s.units) if (o.id === s.team[slot]) u = o;
    if (u && wants(s, u, slot)) { release(s, slot); return; }
  }
}

/** The careless player: the „best team” key, „Go!”, and the auto switch. */
export function carelessMove(s: GameState): void {
  if (s.status !== 'playing' || s.stage !== 'place') return;
  bestTeam(s);
  s.auto = true;
  ready(s);
}
