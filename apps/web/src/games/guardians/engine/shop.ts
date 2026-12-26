import { MAX_TIER, PART_IDS, PART_PRICES, type PartId, type PilotId, type RocketId } from './data';
import { pilotOpen, rocketOpen, type Save } from './save';

/* What the hangar does with a save: it loads with the hangar and with the news of a stage (ui/news.tsx), and a flight starts without it. */

/** What the next tier of a part costs (null: it has them all). */
export const partPrice = (save: Save, part: PartId): number | null => (save.parts[part] >= MAX_TIER ? null : PART_PRICES[save.parts[part]]!);

/** Whether the raindrops kept would pay for a part now: what the hangar's key and card show with a small sign. */
export const partWaits = (save: Save): boolean => PART_IDS.some((id) => (partPrice(save, id) ?? Infinity) <= save.drops);

/** The save with a part one tier up, paid for; null when it cannot be bought (no tier left, or not enough raindrops). */
export function buyPart(save: Save, part: PartId): Save | null {
  const price = partPrice(save, part);
  if (price === null || save.drops < price) return null;
  return { ...save, drops: save.drops - price, parts: { ...save.parts, [part]: save.parts[part] + 1 } };
}

/** The rocket and the pilot in use, changed only to ones that are open. */
export const pickRocket = (save: Save, id: RocketId): Save => (rocketOpen(save, id) ? { ...save, rocket: id } : save);
export const pickPilot = (save: Save, id: PilotId): Save => (pilotOpen(save, id) ? { ...save, pilot: id } : save);
