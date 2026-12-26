import type { PartId, PilotId, RocketId } from './data';
import { partPrice, pilotOpen, rocketOpen, type Save } from './save';

/* What only the hangar does with a save: it loads with the hangar, and a flight starts without it. */

/** The save with a part one tier up, paid for; null when it cannot be bought (no tier left, or not enough raindrops). */
export function buyPart(save: Save, part: PartId): Save | null {
  const price = partPrice(save, part);
  if (price === null || save.drops < price) return null;
  return { ...save, drops: save.drops - price, parts: { ...save.parts, [part]: save.parts[part] + 1 } };
}

/** The rocket and the pilot in use, changed only to ones that are open. */
export const pickRocket = (save: Save, id: RocketId): Save => (rocketOpen(save, id) ? { ...save, rocket: id } : save);
export const pickPilot = (save: Save, id: PilotId): Save => (pilotOpen(save, id) ? { ...save, pilot: id } : save);
