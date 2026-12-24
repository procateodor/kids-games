import type { RoomSpec } from '../kit/scenery';

/**
 * The pantry of each chapter: winter is coming outside its window, from the last days of summer to the snow, and the
 * room wears the season's sign and colour on its wall and on the cloth's hem. None of the signs is a toy's shape.
 */
const ROOMS: readonly RoomSpec[] = [
  { sign: 'clover', wash: 'leaf', view: { seed: 71, season: 'summer', hour: 'day', props: [{ what: 'tree', side: -1, at: 0.8, tall: 1.6 }, { what: 'house', side: 1, at: 1.1, tall: 1.2 }] } },
  { sign: 'sprig', wash: 'green', view: { seed: 72, season: 'summer', hour: 'warm', props: [{ what: 'windmill', side: 1, at: 1, tall: 1.6 }, { what: 'fence', side: -1, at: 1.1, tall: 0.6 }] } },
  { sign: 'daisy', wash: 'gold', view: { seed: 73, season: 'autumn', hour: 'day', props: [{ what: 'hay', side: -1, at: 1, tall: 1.1 }, { what: 'barn', side: 1, at: 1.1, tall: 1.3 }] } },
  { sign: 'leaf', wash: 'orange', view: { seed: 74, season: 'autumn', hour: 'warm', props: [{ what: 'tree', side: -1, at: 0.9, tall: 1.7 }, { what: 'well', side: 1, at: 1, tall: 1.2 }] } },
  { sign: 'drop', wash: 'blue', view: { seed: 75, season: 'autumn', hour: 'day', lake: true, props: [{ what: 'reeds', side: -1, at: 0.8, tall: 1.4 }, { what: 'boat', side: 1, at: 1.1, tall: 1.4 }] } },
  { sign: 'moon', wash: 'purple', view: { seed: 76, season: 'autumn', hour: 'dusk', props: [{ what: 'lantern', side: -1, at: 0.7, tall: 1.5 }, { what: 'house', side: 1, at: 1.1, tall: 1.3 }] } },
  { sign: 'cloud', wash: 'pink', view: { seed: 77, season: 'winter', hour: 'warm', mountains: true, props: [{ what: 'pine', side: 1, at: 0.8, tall: 1.5 }] } },
  { sign: 'flake', wash: 'water', view: { seed: 78, season: 'winter', hour: 'day', props: [{ what: 'pine', side: -1, at: 0.7, tall: 1.7 }, { what: 'pine', side: -1, at: 1.5, tall: 1.2, back: true }, { what: 'house', side: 1, at: 1, tall: 1.2 }] } },
];
export const roomOf = (unit: number): RoomSpec => ROOMS[(unit - 1) % ROOMS.length]!;
