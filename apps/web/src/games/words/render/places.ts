import type { FriendId } from '../../kit/cast';
import type { SceneSpec } from '../../kit/scenery';

/** A unit's place and who waits there. */
export interface Place { id: string; scene: SceneSpec; who: readonly FriendId[] }
const PLACES: Record<string, Place> = {
  u1: { id: 'meadow', who: ['tup'], scene: { seed: 23, season: 'spring', hour: 'day', props: [{ what: 'birch', side: -1, at: 0.25, tall: 0.9, back: true }, { what: 'fence', side: 1, at: 0.4, tall: 0.42, back: true }, { what: 'bush', side: 1, at: 0.2, tall: 0.5, wide: true }] } },
  u3: { id: 'castle', who: ['ilinca'], scene: { seed: 31, season: 'summer', hour: 'warm', mountains: true, props: [{ what: 'tower', side: 1, at: 0.3, tall: 1.05, back: true }, { what: 'pine', side: -1, at: 0.28, tall: 0.9, back: true }] } },
  endless: { id: 'yard', who: ['tup', 'mimi'], scene: { seed: 12, season: 'summer', hour: 'day', mountains: true, props: [{ what: 'apple', side: -1, at: 0.35, tall: 1.2, back: true }, { what: 'barn', side: 1, at: 0.4, tall: 0.9, back: true }] } },
};
export const placeOf = (levelId: string): Place => PLACES[levelId.split('-')[0]!] ?? PLACES.u1!;
