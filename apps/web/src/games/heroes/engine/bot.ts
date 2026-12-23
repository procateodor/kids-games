import { BOSSES, HEROES } from './data';
import { bestTeam, canRelease, ready, release } from './game';
import type { GameState, HeroId, Unit } from './types';

/**
 * A player for the tests and the dev tools' autopilot. On the grid it presses the „best team” key and „Go!”. In the
 * match it does the one thing a player does: it chooses the moment of each special. Those that cheer go at once (but
 * not while a Shade hides and nobody else is left); those that restore wait until pep is missing; shields wait for a
 * boss's big sulk; dazzles wait for a boss to puff up, so that its move never comes.
 */
const bossOf = (s: GameState): Unit | null => { for (const u of s.units) if (u.side === 1 && u.alive && u.boss >= 0) return u; return null; };

/** Whether what the boss is about to do is worth a shield. */
function bigSulk(s: GameState, boss: Unit): boolean {
  const b = BOSSES[boss.boss]!;
  return b.patterns[boss.pattern % b.patterns.length]!.some(([op]) => op === 'hit');
}

function wants(s: GameState, u: Unit): boolean {
  const d = HEROES[u.hero as HeroId];
  const boss = bossOf(s);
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
  switch (d.kind) {
    case 'cheer':
      return true;
    case 'restore':
      if (u.hero === 'pufi') return down > 0 || low < 0.45;
      return missing / Math.max(1, up) > 0.28 || low < 0.4;
    case 'shield':
      if (boss && boss.tell > 0 && bigSulk(s, boss)) return boss.tell < 45;
      // (with a big sulk on its way soon, the shield waits for it)
      if (boss && bigSulk(s, boss) && boss.timer < 300 && low > 0.35) return false;
      return low < 0.6;
    default:
      if (boss && boss.dazeT <= 0) {
        // a dazzle that reaches the boss waits for it to puff up
        const reaches = u.hero === 'ula' || u.hero === 'libi' || (u.hero === 'lici' && Math.hypot(boss.x - u.x, boss.y - u.y) < 5) || (u.hero === 'tibi' && seen === 1);
        if (reaches) return boss.tell > 0 || boss.timer > 420;
      }
      return true;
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
    if (u && wants(s, u)) { release(s, slot); return; }
  }
}

/** The careless player: the „best team” key, „Go!”, and the auto switch. */
export function carelessMove(s: GameState): void {
  if (s.status !== 'playing' || s.stage !== 'place') return;
  bestTeam(s);
  s.auto = true;
  ready(s);
}
