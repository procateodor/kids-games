import { BASKET, FIELD, RIM_Y, SLOW, aimAt, landingX, stepsToRim } from './game';
import type { GameState, Item } from './types';

/**
 * A player for the tests and the dev tools' autopilot. It sees what a child sees (what hangs and falls, the shadows
 * on the grass, the wind) and moves the basket no faster than a held key does, so a level it wins can be won from the
 * keyboard. It goes under the next good fruit that counts, takes a golden one or a gift on the way when that costs
 * nothing, and never stands or passes under a rotten fruit as it reaches the basket.
 */

/** The furthest the basket goes in a step under a key. */
const PACE = BASKET.speed / 60;

export function botMove(s: GameState): void {
  if (s.status !== 'playing') return;
  const b = s.basket;
  const half = b.w / 2;
  const rate = s.power.slow > 0 ? SLOW : 1;
  const mouth = RIM_Y + BASKET.depth;

  // the next fruit that counts and the next bonus, of those the basket can still get under
  let must: Item | null = null;
  let mustT = Infinity;
  let bonus: Item | null = null;
  let bonusT = Infinity;
  for (const it of s.items) {
    if (it.variant === 'rotten' || it.y > mouth) continue;
    const t = stepsToRim(it) / rate;
    if (Math.abs(landingX(s, it) - b.x) - (half - 0.2) > PACE * (t + 4)) continue;
    if (it.must) { if (t < mustT) { must = it; mustT = t; } }
    else if ((it.power || it.variant === 'golden' || it.melonX !== undefined) && t < bonusT) { bonus = it; bonusT = t; }
  }
  let target = must;
  let targetT = mustT;
  // a bonus first only when the fruit that counts can still be reached after it
  if (bonus && (!must || (bonusT < mustT && Math.abs(landingX(s, bonus) - landingX(s, must)) - (half - 0.2) < PACE * (mustT - bonusT) * 0.8))) {
    target = bonus;
    targetT = bonusT;
  }
  let want = target ? landingX(s, target) : FIELD.w / 2;

  // never under a rotten fruit as it comes to the rim: `keep` is the nearest the basket's middle may be to it then
  const keep = half + BASKET.pad + 0.2;
  for (const it of s.items) {
    if (it.variant !== 'rotten' || it.y > mouth) continue;
    const t = stepsToRim(it) / rate;
    const x = t > 3 ? landingX(s, it) : it.x;
    // not where the basket means to stand, if the rotten one lands about when the target does
    if (Math.abs(want - x) < keep && (target ? Math.abs(t - targetT) < 40 : t < 60)) want = x + (want >= x ? keep : -keep);
  }
  let next = b.x + Math.max(-PACE, Math.min(PACE, want - b.x));
  for (const it of s.items) {
    if (it.variant !== 'rotten' || it.y > mouth) continue;
    const t = stepsToRim(it) / rate - 3;
    const x = t > 0 ? landingX(s, it) : it.x;
    const from = b.x - x;
    if (Math.abs(from) >= keep) {
      // beside its place: the basket passes under it only with time to come out the other side, else it waits at the edge
      if (Math.abs(next - x) < keep && (Math.abs(from) + keep) / PACE + 2 >= t) next = x + (from > 0 ? keep : -keep);
    } else if (t < (keep * 2) / PACE + 6) {
      // under it, and it is coming: out by the side the basket is going to if there is time, else by the nearer side
      const ahead = want >= b.x ? 1 : -1;
      const out = (keep - ahead * from) / PACE + 2 < t ? ahead : from >= 0 ? 1 : -1;
      next = b.x + out * PACE;
    }
  }
  aimAt(s, next);
}
