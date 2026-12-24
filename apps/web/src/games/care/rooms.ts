import type { RoomSpec } from '../kit/scenery';

/**
 * The wash place of each chapter: the season and the place outside its window, the sign on its wall and on its string of
 * paper cut-outs, and the colour that washes the wall. No sign is a drop, a leaf
 * or a twig: those are what the child washes off. The look the child chose stays what it is: its walls, its tub.
 */
const ROOMS: readonly RoomSpec[] = [
  { sign: 'daisy', wash: 'pink', view: { seed: 61, season: 'spring', hour: 'day', props: [{ what: 'birch', side: -1, at: 0.7, tall: 1.6 }, { what: 'house', side: 1, at: 1, tall: 1.2 }] } },
  { sign: 'shell', wash: 'blue', view: { seed: 62, season: 'summer', hour: 'day', lake: true, props: [{ what: 'boat', side: 1, at: 1.1, tall: 1.5 }, { what: 'reeds', side: -1, at: 0.7, tall: 1.3 }] } },
  { sign: 'mushroom', wash: 'orange', view: { seed: 63, season: 'autumn', hour: 'warm', props: [{ what: 'tree', side: -1, at: 0.9, tall: 1.7 }, { what: 'barn', side: 1, at: 1.1, tall: 1.3 }] } },
  { sign: 'moon', wash: 'purple', view: { seed: 64, season: 'summer', hour: 'dusk', props: [{ what: 'tent', side: 1, at: 1, tall: 1.2 }, { what: 'pine', side: -1, at: 0.7, tall: 1.7 }] } },
  { sign: 'flake', wash: 'water', view: { seed: 65, season: 'winter', hour: 'day', mountains: true, props: [{ what: 'pine', side: -1, at: 0.7, tall: 1.6 }, { what: 'house', side: 1, at: 1, tall: 1.2 }] } },
  { sign: 'tulip', wash: 'leaf', view: { seed: 66, season: 'spring', hour: 'warm', props: [{ what: 'windmill', side: 1, at: 1, tall: 1.6 }, { what: 'apple', side: -1, at: 0.8, tall: 1.5 }] } },
  { sign: 'cloud', wash: 'green', view: { seed: 67, season: 'summer', hour: 'warm', lake: true, props: [{ what: 'boat', side: -1, at: 1.1, tall: 1.5 }, { what: 'tower', side: 1, at: 0.7, tall: 1.5, back: true }] } },
  { sign: 'clover', wash: 'gold', view: { seed: 68, season: 'autumn', hour: 'dusk', props: [{ what: 'bigtop', side: 1, at: 1.1, tall: 1.5 }, { what: 'balloon', side: -1, at: 0.8, tall: 1.2, up: 0.6 }] } },
];
export const roomOf = (unit: number): RoomSpec => ROOMS[(unit - 1) % ROOMS.length]!;
