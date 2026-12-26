import { PART_IDS, type PartId } from './data';
import { makeBot } from './bot';
import { configFromLevel } from './config';
import { createGame, tick } from './game';
import { applyRewards, type Save } from './save';
import { buyPart, partPrice } from './shop';
import { adventureStars } from './scoring';
import type { GameState, LevelDef, Loadout } from './types';

/**
 * The simulated player (D-200): it plays a stage with the rocket a save gives, and spends raindrops in the hangar by a
 * plain rule. The balance tests play the whole journey with it; nothing here is part of the game itself.
 */

/** A stage played to its end by a bot (at most six minutes of it). */
export function playStage(def: LevelDef, loadout: Loadout, bot = makeBot()): GameState {
  const s = createGame(configFromLevel(def, loadout));
  while (s.status === 'playing' && s.timeMs < 360_000) { bot(s); tick(s); }
  return s;
}

/** The hangar's rule: while something can be paid for, the part on the lowest tier goes up one (the nose first among equals). */
const ORDER: readonly PartId[] = ['nose', 'hull', 'lamp', 'engine', 'wings'];
export function spend(save: Save): Save {
  for (;;) {
    let pick: PartId | null = null;
    for (const p of ORDER) {
      const price = partPrice(save, p);
      if (price === null || price > save.drops) continue;
      if (!pick || save.parts[p] < save.parts[pick]) pick = p;
    }
    const next = pick && buyPart(save, pick);
    if (!next) return save;
    save = next;
  }
}

/** The save after a stage played: what it gave is added and spent. */
export function after(save: Save, stage: number, s: GameState): Save {
  return spend(applyRewards(save, { stage, won: s.status === 'won', stars: adventureStars(s), drops: s.drops }).save);
}

/** The rocket's worth in one number, for the balance table: its parts' tiers summed. */
export const tiers = (save: Save): number => PART_IDS.reduce((a, p) => a + save.parts[p], 0);
