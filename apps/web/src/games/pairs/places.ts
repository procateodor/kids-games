import type { Place } from '../kit/place';
import type { SceneSpec } from '../kit/scenery';

/**
 * Where the cards are laid: the friends' own corner of the meadow, the big meadow by the lake, and the evening camp
 * where friends and their things come together. An endless run has the place of its pace (kit/place.ts).
 */
const PLACES: Readonly<Record<Place, SceneSpec>> = {
  1: { seed: 21, season: 'spring', hour: 'day', props: [{ what: 'mushroom', side: -1, at: 0.5, tall: 1.05 }, { what: 'bush', side: -1, at: 1.35, tall: 0.45 }, { what: 'birch', side: 1, at: 1.15, tall: 1, back: true }, { what: 'sunflowers', side: 1, at: 0.45, tall: 0.95 }] },
  2: { seed: 22, season: 'summer', hour: 'day', lake: true, props: [{ what: 'house', side: -1, at: 1.2, tall: 0.6, back: true }, { what: 'reeds', side: -1, at: 0.4, tall: 0.95 }, { what: 'boat', side: 1, at: 0.8, tall: 1 }] },
  3: { seed: 25, season: 'autumn', hour: 'dusk', mountains: true, props: [{ what: 'tree', side: -1, at: 1.15, tall: 1, back: true }, { what: 'lantern', side: -1, at: 0.35, tall: 1.1 }, { what: 'tent', side: 1, at: 0.65, tall: 0.95 }, { what: 'pine', side: 1, at: 1.5, tall: 1, wide: true, back: true }] },
};
export const sceneOf = (place: Place): SceneSpec => PLACES[place];
