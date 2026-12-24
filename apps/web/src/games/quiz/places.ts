import type { SceneSpec } from '../kit/scenery';

/**
 * Where each chapter is asked, by what it asks about: a meadow with a balloon, a farm, a playground, an orchard, a
 * market, a camp among the pines, a tree house, a lake, a village with its clock, the mountains at dusk, the beehives,
 * a fair. Some words of the table stand on the place itself, so it is never dark by day.
 */
const PLACES: readonly SceneSpec[] = [
  { seed: 1, season: 'spring', hour: 'day', props: [{ what: 'balloon', side: 1, at: 0.8, tall: 1.05, up: 0.55 }, { what: 'birch', side: -1, at: 0.42, tall: 1.15 }, { what: 'fence', side: -1, at: 1.35, tall: 0.5 }, { what: 'bush', side: 1, at: 0.6, tall: 0.55 }, { what: 'birch', side: 1, at: 1.9, tall: 1.2, wide: true }] },
  { seed: 2, season: 'autumn', hour: 'warm', props: [{ what: 'barn', side: 1, at: 0.72, tall: 1.2 }, { what: 'hay', side: -1, at: 0.5, tall: 0.75 }, { what: 'fence', side: -1, at: 1.5, tall: 0.45 }, { what: 'tree', side: -1, at: 1.1, tall: 1.2, wide: true, back: true }] },
  { seed: 3, season: 'summer', hour: 'day', props: [{ what: 'kite', side: 1, at: 1.35, tall: 1.5, back: true }, { what: 'blocks', side: 1, at: 0.55, tall: 0.95 }, { what: 'tree', side: -1, at: 0.45, tall: 1.15 }, { what: 'bush', side: -1, at: 1.3, tall: 0.42 }] },
  { seed: 4, season: 'spring', hour: 'day', props: [{ what: 'apple', side: -1, at: 0.45, tall: 1.2 }, { what: 'sunflowers', side: 1, at: 0.45, tall: 1 }, { what: 'fence', side: 1, at: 1.35, tall: 0.45 }, { what: 'apple', side: -1, at: 1.6, tall: 1.1, wide: true }, { what: 'well', side: 1, at: 1.9, tall: 1, wide: true }] },
  { seed: 5, season: 'autumn', hour: 'warm', props: [{ what: 'stall', side: 1, at: 0.68, tall: 1.1 }, { what: 'tree', side: -1, at: 0.42, tall: 1.2 }, { what: 'well', side: -1, at: 1.4, tall: 0.8, back: true }, { what: 'house', side: 1, at: 1.9, tall: 1.2, wide: true, back: true }] },
  { seed: 6, season: 'summer', hour: 'day', props: [{ what: 'pine', side: -1, at: 0.8, tall: 0.95, back: true }, { what: 'pine', side: -1, at: 0.3, tall: 1.35 }, { what: 'pine', side: 1, at: 1.25, tall: 1.2, back: true }, { what: 'tent', side: 1, at: 0.62, tall: 0.85 }, { what: 'mushroom', side: -1, at: 1.5, tall: 0.9, wide: true }] },
  { seed: 7, season: 'autumn', hour: 'warm', props: [{ what: 'tree', side: 1, at: 1.7, tall: 1.2, wide: true, back: true }, { what: 'treehouse', side: -1, at: 0.62, tall: 1.35 }, { what: 'mailbox', side: 1, at: 0.4, tall: 0.75 }, { what: 'bush', side: 1, at: 1.2, tall: 0.45 }] },
  { seed: 8, season: 'summer', hour: 'day', lake: true, props: [{ what: 'house', side: -1, at: 0.6, tall: 0.6, back: true }, { what: 'boat', side: 1, at: 0.85, tall: 1.05 }, { what: 'reeds', side: -1, at: 0.4, tall: 0.95 }, { what: 'boat', side: -1, at: 2, tall: 0.7, wide: true }] },
  { seed: 9, season: 'autumn', hour: 'warm', props: [{ what: 'house', side: 1, at: 1.3, tall: 0.75, back: true }, { what: 'tower', side: 1, at: 0.5, tall: 1.35 }, { what: 'windmill', side: -1, at: 0.55, tall: 1.2, back: true }, { what: 'bush', side: -1, at: 1.1, tall: 0.4 }] },
  { seed: 10, season: 'winter', hour: 'dusk', mountains: true, props: [{ what: 'pine', side: -1, at: 0.95, tall: 0.75, back: true }, { what: 'pine', side: -1, at: 0.4, tall: 1.1 }, { what: 'telescope', side: 1, at: 0.6, tall: 0.9 }, { what: 'balloon', side: 1, at: 1.7, tall: 1.1, up: 1.3, wide: true }] },
  { seed: 11, season: 'spring', hour: 'day', props: [{ what: 'hive', side: -1, at: 1.25, tall: 0.6, back: true }, { what: 'hive', side: -1, at: 0.5, tall: 0.85 }, { what: 'apple', side: 1, at: 1.35, tall: 1.05, back: true }, { what: 'sunflowers', side: 1, at: 0.45, tall: 1.05 }] },
  { seed: 12, season: 'autumn', hour: 'dusk', props: [{ what: 'balloon', side: -1, at: 1.2, tall: 0.9, up: 0.6 }, { what: 'bigtop', side: 1, at: 0.72, tall: 1.2 }, { what: 'lantern', side: -1, at: 0.35, tall: 1.05 }, { what: 'stall', side: -1, at: 1.9, tall: 0.95, wide: true }] },
];
export const placeOf = (unit: number): SceneSpec => PLACES[(unit - 1) % PLACES.length]!;
