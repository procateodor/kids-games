import { HEROES, ROLES, TEAM_SIZE, TALENT_COUNT, TALENT_PRICES, heroPower, talentTier, teamPower } from './data';
import { LEVELS } from './levels';
import { REPLAY_SHARE, choicesDue, ownedIds, starsOf, teamOf, type Save } from './save';
import { buyGear, buyLevel, gearPrice, nextLevelPrice, raiseStar, starPrice, talentOpen } from './shop';
import type { HeroId, Role } from './types';

/**
 * What the camp would say to a team that is not strong enough yet (D-197): the one thing that costs the least and
 * helps the most, worked out from the save alone. What costs no coins comes first (a hero the camp owes a choice of,
 * places left free on the grid while heroes wait beside it, a star of friendship the badges already pay for, a talent the points already pay for); then, of what the coins
 * can pay now, whatever lifts the team's power most for its price (a team level, or the gear of a role that plays).
 * When nothing can be paid for, it names the stage already won that gives the most coins when played again, and
 * what those coins are being kept for.
 */
export type Advice =
  | { kind: 'hero' }
  | { kind: 'seat'; n: number }
  | { kind: 'star'; hero: HeroId; to: number; price: number; have: number }
  | { kind: 'talent'; price: number; have: number }
  | { kind: 'level'; to: number; price: number; have: number }
  | { kind: 'gear'; role: Role; price: number; have: number }
  | { kind: 'replay'; stage: number; coins: number; wants: number; have: number }
  | { kind: 'none' };

/** The heroes a save plays with: those on its grid, or its five strongest when the grid is empty. */
function playing(save: Save): HeroId[] {
  const on = save.lineup.filter((id): id is HeroId => !!id && (save.heroes[id] ?? 0) > 0);
  if (on.length) return on;
  const team = teamOf(save);
  return ownedIds(save).sort((a, b) => heroPower(b, save.heroes[b] ?? 1, team) - heroPower(a, save.heroes[a] ?? 1, team)).slice(0, 5);
}

export function advise(save: Save): Advice {
  if (choicesDue(save) > 0) return { kind: 'hero' };
  const on = save.lineup.filter(Boolean).length;
  const seats = Math.min(TEAM_SIZE - on, ownedIds(save).length - on);
  if (on && seats > 0) return { kind: 'seat', n: seats };
  const ids = playing(save);
  const power = (s: Save): number => teamPower(teamOf(s), ids);
  const now = power(save);
  // a star of friendship for someone who plays, paid with badges already kept: the one that lifts the team most
  let star: Advice | null = null;
  let most = 0;
  for (const id of ids) {
    const price = starPrice(save, id);
    const next = price === null ? null : raiseStar(save, id);
    if (!next || price === null) continue;
    const gain = power(next) - now;
    if (gain > most) { most = gain; star = { kind: 'star', hero: id, to: (save.heroes[id] ?? 1) + 1, price, have: save.badges[id] ?? 0 }; }
  }
  if (star) return star;
  // a talent the points already pay for: the cheapest open one
  let talent = -1;
  for (let i = 0; i < TALENT_COUNT; i++) {
    const price = TALENT_PRICES[talentTier(i)]!;
    if (talentOpen(save, i) && price <= save.sparks && (talent < 0 || price < TALENT_PRICES[talentTier(talent)]!)) talent = i;
  }
  if (talent >= 0) return { kind: 'talent', price: TALENT_PRICES[talentTier(talent)]!, have: save.sparks };
  // what the coins can pay now: the most power for the price
  let best: Advice | null = null;
  let worth = 0;
  let wants = 0;
  const level = nextLevelPrice(save);
  if (level !== null) {
    wants = level;
    const next = buyLevel(save);
    if (next) { worth = (power(next) - now) / level; best = { kind: 'level', to: save.level + 1, price: level, have: save.coins }; }
  }
  const roles = new Set(ids.map((id) => HEROES[id].role));
  ROLES.forEach((role, slot) => {
    const price = gearPrice(save, slot);
    if (price === null || !roles.has(role)) return;
    if (!wants || price < wants) wants = price;
    const next = buyGear(save, slot);
    if (!next) return;
    const w = (power(next) - now) / price;
    if (w > worth) { worth = w; best = { kind: 'gear', role, price, have: save.coins }; }
  });
  if (best) return best;
  // nothing yet: the stage already won that gives the most coins when it is played again
  let stage = 0;
  let coins = 0;
  LEVELS.forEach((def, i) => {
    const c = Math.round(def.coins * REPLAY_SHARE);
    if (starsOf(save, i + 1) > 0 && c >= coins) { coins = c; stage = i + 1; }
  });
  return stage ? { kind: 'replay', stage, coins, wants, have: save.coins } : { kind: 'none' };
}

/** What waits in the camp now, as its screen: someone to choose or a star to give, or what the coins and the points would pay for. */
export function teamWaits(save: Save): 'team' | 'gear' | 'shop' | null {
  const { kind } = advise(save);
  return kind === 'hero' || kind === 'star' ? 'team' : kind === 'gear' ? 'gear' : kind === 'level' || kind === 'talent' ? 'shop' : null;
}
