import type { FriendId } from '../../kit/cast';
import type { SceneSpec } from '../../kit/scenery';
import type { Material } from './palette';

/** A unit's place, what its letters are written on and who waits there. */
export interface Place { id: string; of: Material; scene: SceneSpec; who: readonly FriendId[] }
const PLACES: Record<string, Place> = {
  u1: { id: 'meadow', of: 'stone', who: ['tup', 'mimi'], scene: { seed: 23, season: 'spring', hour: 'day', props: [{ what: 'birch', side: -1, at: 0.25, tall: 0.9, back: true }, { what: 'fence', side: 1, at: 0.4, tall: 0.42, back: true }, { what: 'bush', side: 1, at: 0.2, tall: 0.5, wide: true }] } },
  u2: { id: 'stream', of: 'shell', who: ['oac', 'nori'], scene: { seed: 41, season: 'summer', hour: 'day', lake: true, mountains: true, props: [{ what: 'birch', side: 1, at: 0.24, tall: 0.95, back: true }, { what: 'bush', side: -1, at: 0.22, tall: 0.5 }] } },
  u3: { id: 'orchard', of: 'apple', who: ['mimi', 'tup'], scene: { seed: 17, season: 'autumn', hour: 'warm', props: [{ what: 'apple', side: -1, at: 0.3, tall: 1.1, back: true }, { what: 'apple', side: 1, at: 0.26, tall: 0.9, back: true }, { what: 'fence', side: 1, at: 0.7, tall: 0.4, back: true, wide: true }] } },
  u4: { id: 'field', of: 'cookie', who: ['martinel', 'sori'], scene: { seed: 52, season: 'summer', hour: 'warm', props: [{ what: 'windmill', side: 1, at: 0.3, tall: 1.05, back: true }, { what: 'hay', side: -1, at: 0.28, tall: 0.6, back: true }, { what: 'sunflowers', side: -1, at: 0.75, tall: 0.5, wide: true }] } },
  u5: { id: 'forest', of: 'wood', who: ['martinel', 'ilinca'], scene: { seed: 8, season: 'summer', hour: 'day', props: [{ what: 'pine', side: -1, at: 0.22, tall: 1.2, back: true }, { what: 'pine', side: 1, at: 0.26, tall: 1.05, back: true }, { what: 'tree', side: 1, at: 0.8, tall: 0.85, back: true, wide: true }] } },
  u6: { id: 'farm', of: 'button', who: ['mimi', 'oac'], scene: { seed: 36, season: 'autumn', hour: 'day', props: [{ what: 'barn', side: 1, at: 0.34, tall: 0.95, back: true }, { what: 'hay', side: -1, at: 0.26, tall: 0.55, back: true }] } },
  u7: { id: 'winter', of: 'snow', who: ['nori', 'tup'], scene: { seed: 29, season: 'winter', hour: 'dusk', mountains: true, props: [{ what: 'house', side: 1, at: 0.32, tall: 0.95, back: true }, { what: 'pine', side: -1, at: 0.26, tall: 1, back: true }] } },
  u8: { id: 'castle', of: 'jewel', who: ['ilinca', 'martinel'], scene: { seed: 31, season: 'spring', hour: 'warm', mountains: true, props: [{ what: 'tower', side: 1, at: 0.3, tall: 1.05, back: true }, { what: 'pine', side: -1, at: 0.28, tall: 0.9, back: true }] } },
  endless: { id: 'yard', of: 'stone', who: ['tup', 'mimi'], scene: { seed: 12, season: 'summer', hour: 'day', mountains: true, props: [{ what: 'apple', side: -1, at: 0.35, tall: 1.2, back: true }, { what: 'barn', side: 1, at: 0.4, tall: 0.9, back: true }] } },
};
export const placeOf = (levelId: string): Place => PLACES[levelId.split('-')[0]!] ?? PLACES.u1!;
