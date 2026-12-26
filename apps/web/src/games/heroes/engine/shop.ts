import { GEAR_PRICES, MAX_LEVEL, MAX_STARS, MAX_TIER, POOL, STARS_PER_CHOICE, STAR_BADGES, TALENT_COUNT, TALENT_PRICES, levelPrice, talentTier } from './data';
import { choicesDue, hasTalent, join, owns, type Save } from './save';
import type { HeroId } from './types';

/**
 * What only the camp does with a save (D-197): the choice of a hero, and what a level, gear, a talent and a star cost and
 * the buying of them. A file apart from
 * save.ts, which the play screen needs as well: this one loads with the camp. A save in, a save out.
 */
/** The three (or fewer) heroes the next choice is among, shown openly: the first of the seven not yet chosen. */
export const offer = (save: Save): HeroId[] => POOL.filter((id) => !owns(save, id)).slice(0, 3);

/** The stars the next choice comes at (0: there is none left). */
export function nextChoiceAt(save: Save): number {
  const taken = POOL.filter((id) => owns(save, id)).length;
  return taken >= POOL.length ? 0 : (taken + 1) * STARS_PER_CHOICE;
}

export function buyTalent(save: Save, i: number): Save | null {
  const price = TALENT_PRICES[talentTier(i)]!;
  if (i < 0 || i >= TALENT_COUNT || !talentOpen(save, i) || save.sparks < price) return null;
  return { ...save, sparks: save.sparks - price, talents: save.talents | (1 << i) };
}

/** Takes one of the heroes on offer, when a choice is due. */
export function chooseHero(save: Save, id: HeroId): Save | null {
  if (choicesDue(save) < 1 || !offer(save).includes(id)) return null;
  return join(save, id);
}

/** What the next team level costs (null: the team is at the top). */
export const nextLevelPrice = (save: Save): number | null => (save.level >= MAX_LEVEL ? null : levelPrice(save.level));
export function buyLevel(save: Save): Save | null {
  const price = nextLevelPrice(save);
  return price === null || save.coins < price ? null : { ...save, coins: save.coins - price, level: save.level + 1 };
}

/** What the next tier of a role's gear costs (null: it has them all). */
export const gearPrice = (save: Save, slot: number): number | null => ((save.gear[slot] ?? MAX_TIER) >= MAX_TIER ? null : GEAR_PRICES[save.gear[slot]!]!);
export function buyGear(save: Save, slot: number): Save | null {
  const price = gearPrice(save, slot);
  if (price === null || save.coins < price) return null;
  const gear = [...save.gear];
  gear[slot]!++;
  return { ...save, coins: save.coins - price, gear };
}

/** Whether a talent can be bought now: not bought yet, the one before it in its branch bought, enough sparkles. */
export const talentOpen = (save: Save, i: number): boolean => !hasTalent(save, i) && (talentTier(i) === 0 || hasTalent(save, i - 1));

/** The badges a hero's next star of friendship asks (null: five stars already, or not joined). */
export const starPrice = (save: Save, id: HeroId): number | null => { const n = save.heroes[id] ?? 0; return n < 1 || n >= MAX_STARS ? null : STAR_BADGES[n - 1]!; };
export function raiseStar(save: Save, id: HeroId): Save | null {
  const price = starPrice(save, id);
  if (price === null || (save.badges[id] ?? 0) < price) return null;
  return { ...save, heroes: { ...save.heroes, [id]: (save.heroes[id] ?? 1) + 1 }, badges: { ...save.badges, [id]: (save.badges[id] ?? 0) - price } };
}
