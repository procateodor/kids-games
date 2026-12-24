import { GEAR, GEAR_COUNT, HATS, SLOT_IDS, TIERS, type HatItem } from './data';
import { levelOfSave, owns, readSave, whyNotBuy, type Save } from './save';

/**
 * The camp's dealings (D-199): the champion's look, its points taken back, the shop. Each takes a save and gives the
 * new one, or null when it cannot be done. Only the camp needs them, so they load with it and a match starts without.
 */

/** The champion's look, chosen from what there is (numbers out of range are brought back in). */
export function setLook(save: Save, look: Partial<Pick<Save, 'animal' | 'palette' | 'pattern' | 'nick'>>): Save {
  return readSave({ ...save, ...look, made: true });
}

/** Taking every point back to place again costs a few coins, more for a higher level. */
export const redoPrice = (save: Save): number => (save.pts.some((n) => n > 0) ? 10 + 5 * levelOfSave(save) : 0);
export function redoPoints(save: Save): Save | null {
  const price = redoPrice(save);
  if (price <= 0 || save.coins < price) return null;
  return { ...save, coins: save.coins - price, pts: [0, 0, 0, 0, 0, 0] };
}

/** The save with a thing bought and put on; null when it cannot be bought. */
export function buyGear(save: Save, id: number): Save | null {
  const item = GEAR[id];
  if (!item || whyNotBuy(save, item)) return null;
  const own = save.own.padEnd(GEAR_COUNT, '0').split('');
  own[id] = '1';
  const wear = save.wear.slice();
  wear[item.slot] = item.tier;
  return { ...save, coins: save.coins - item.price, own: own.join(''), wear };
}

/** Why a hat cannot be bought now, or null when it can: its champion is still to be beaten, or the coins are short. */
export function whyNotHat(save: Save, hat: HatItem): 'owned' | 'champion' | 'coins' | null {
  if (save.hats[hat.id - 1] === '1') return 'owned';
  if (save.cleared < hat.league * 8) return 'champion';
  return hat.price > save.coins ? 'coins' : null;
}
/** The save with a hat bought and put on; null when it cannot be bought. */
export function buyHat(save: Save, id: number): Save | null {
  const item = HATS[id - 1];
  if (!item || whyNotHat(save, item)) return null;
  const hats = save.hats.padEnd(HATS.length, '0').split('');
  hats[id - 1] = '1';
  return { ...save, coins: save.coins - item.price, hats: hats.join(''), hat: id };
}
/** A hat owned put on, or taken off with 0. */
export const wearHat = (save: Save, id: number): Save => (id === 0 || save.hats[id - 1] === '1' ? { ...save, hat: id } : save);

/** A thing owned put on (or the slot left bare with -1). */
export function wearGear(save: Save, slot: number, tier: number): Save {
  if (slot < 0 || slot >= SLOT_IDS.length || (tier >= 0 && !owns(save, slot * TIERS + tier))) return save;
  const wear = save.wear.slice();
  wear[slot] = tier < 0 ? -1 : tier;
  return { ...save, wear };
}
