import { BRANCHES, ITEMS, TALENT_PRICES, TREE, hasTalent, heroOpen, owns, tierPrice, type ItemId, type Save, type Slot, type TalentId } from './save';
import type { HeroId, Text } from './types';

/**
 * The camp's dealings (D-198): each takes a save and gives the new one, or null when it cannot be done. Only the camp
 * needs them, so they load with it and a trail starts without them.
 */

export const SLOT_NAMES: Record<Slot, Text> = {
  sprayer: { ro: 'Stropitoare', en: 'Sprayer' }, hat: { ro: 'Pălărie', en: 'Hat' }, boots: { ro: 'Încălțări', en: 'Boots' }, pack: { ro: 'Rucsac', en: 'Backpack' },
};

export function buyTier(save: Save, slot: Slot): Save | null {
  const price = tierPrice(save, slot);
  if (price === null || save.coins < price) return null;
  return { ...save, coins: save.coins - price, tiers: { ...save.tiers, [slot]: save.tiers[slot] + 1 } };
}

/** A talent's price, and whether it is the next of its branch. */
export function talentPrice(id: TalentId): number {
  for (const b of BRANCHES) { const i = TREE[b].indexOf(id); if (i >= 0) return TALENT_PRICES[i]!; }
  return 0;
}
export function talentNext(save: Save, id: TalentId): boolean {
  if (hasTalent(save, id)) return false;
  for (const b of BRANCHES) { const i = TREE[b].indexOf(id); if (i >= 0) return i === 0 || hasTalent(save, TREE[b][i - 1]!); }
  return false;
}
export function buyTalent(save: Save, id: TalentId): Save | null {
  if (!talentNext(save, id) || save.coins < talentPrice(id)) return null;
  return { ...save, coins: save.coins - talentPrice(id), talents: [...save.talents, id] };
}

/** The shop sells the gear that has a price; the rest is won on the path. */
export function buyItem(save: Save, id: ItemId): Save | null {
  const price = ITEMS[id].price;
  if (price === undefined || owns(save, id) || save.coins < price) return null;
  return { ...save, coins: save.coins - price, owned: [...save.owned, id], gear: { ...save.gear, [ITEMS[id].slot]: id } };
}

export const wear = (save: Save, id: ItemId): Save => (owns(save, id) ? { ...save, gear: { ...save.gear, [ITEMS[id].slot]: id } } : save);
export const pickHero = (save: Save, id: HeroId): Save => (heroOpen(save, id) ? { ...save, hero: id } : save);
