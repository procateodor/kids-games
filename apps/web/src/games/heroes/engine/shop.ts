import { POOL, STARS_PER_CHOICE, TALENT_COUNT, TALENT_PRICES, talentTier } from './data';
import { choicesDue, owns, talentOpen, type Save } from './save';
import type { HeroId } from './types';

/**
 * What only the camp does with a save (D-197): the choice of a hero and the buying of a talent. A file apart from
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
  return { ...save, heroes: { ...save.heroes, [id]: 1 } };
}
