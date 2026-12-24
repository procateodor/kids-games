import { makeBot } from './bot';
import { configFromLevel, type Shape } from './config';
import { createGame, tick } from './game';
import { BRANCHES, ITEM_IDS, ITEMS, SLOTS, TREE, applyRewards, loadoutOf, owns, tierPrice, type ItemId, type Save, type Slot } from './save';
import { buyItem, buyTalent, buyTier, talentPrice, wear } from './shop';
import { adventureStars, coinsOf } from './scoring';
import type { GameState, LevelDef, Loadout } from './types';

/**
 * The simulated player (D-198): it walks a trail with what a save gives, and spends its drops in the camp by a plain
 * rule. The balance tests walk the whole path with it; nothing here is part of the game itself.
 */

/** A trail played to its end by a bot (at most seven minutes of it); `wide`: with its rooms on their side. */
export function playStage(def: LevelDef, loadout: Loadout, bot = makeBot(), wide: Shape = false, help = 0): GameState {
  const s = createGame(configFromLevel(def, loadout, undefined, wide, help));
  while (s.status === 'playing' && s.timeMs < 420_000) { bot(s); tick(s); }
  return s;
}

/** What the simulated player likes to wear, best first, by slot. */
const LIKES: Record<Slot, readonly ItemId[]> = {
  sprayer: ['long', 'bubbler', 'quick', 'fan', 'can'], hat: ['straw', 'rain', 'crown', 'cap'], boots: ['sneakers', 'springs', 'wellies', 'sandals'], pack: ['soap', 'barrel', 'magnet', 'sack'],
};
const SLOT_ORDER: readonly Slot[] = ['sprayer', 'hat', 'boots', 'pack'];

/** The camp's rule: wear the liked gear that is owned; then, while something can be paid for, buy the cheapest of the next tier of a slot, the next talent of a branch, or a piece from the shop. */
export function spend(save: Save): Save {
  for (const slot of SLOTS) { const best = LIKES[slot].find((id) => owns(save, id)); if (best) save = wear(save, best); }
  for (;;) {
    let price = Infinity;
    let buy: (() => Save | null) | null = null;
    for (const slot of SLOT_ORDER) { const p = tierPrice(save, slot); if (p !== null && p <= save.coins && p < price) { price = p; buy = () => buyTier(save, slot); } }
    for (const b of BRANCHES) {
      const id = TREE[b].find((t) => !save.talents.includes(t));
      if (id && talentPrice(id) <= save.coins && talentPrice(id) < price) { price = talentPrice(id); buy = () => buyTalent(save, id); }
    }
    for (const id of ITEM_IDS) { const p = ITEMS[id].price; if (p !== undefined && !owns(save, id) && p <= save.coins && p < price) { price = p; buy = () => buyItem(save, id); } }
    const next = buy ? buy() : null;
    if (!next) break;
    save = next;
  }
  for (const slot of SLOTS) { const best = LIKES[slot].find((id) => owns(save, id)); if (best) save = wear(save, best); }
  return save;
}

/** The save after a trail played: what it gave is added and spent. */
export function after(save: Save, stage: number, s: GameState): Save {
  return spend(applyRewards(save, { stage, won: s.status === 'won', stars: adventureStars(s), coins: coinsOf(s) }).save);
}

/** The hero's worth in one number, for the balance table: its slots' tiers and its talents. */
export const worth = (save: Save): number => SLOTS.reduce((a, slot) => a + save.tiers[slot], 0) + save.talents.length;
export const loadoutFor = loadoutOf;
