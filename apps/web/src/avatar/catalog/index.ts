import { TINTS, isWish, type DrawerId, type Look, type Outfit, type Piece, type TintId, type Wardrobe } from '../types';
import { CLOTHS, HAIRS, type Dye } from './colours';
import { BACKS } from './backs';
import { CLOTHES } from './clothes';
import { EYES, MARKS, MOUTHS } from './faces';
import { GLASSES } from './glasses';
import { HAIR } from './hair';
import { HANDS } from './hands';
import { HATS } from './hats';
import { KINDS } from './kinds';
import { PALS } from './pals';
import { SCENES } from './scenes';
import { WISH_BACK, WISH_CLOTHES, WISH_HAND, WISH_HAT, WISH_PAL, WISH_SCENE } from './wishes';

/** Free pieces first, then the ones for stars, then the ones for gems, the long wishes last; within each, the order they are drawn in. */
const rank = (x: Piece) => (!x.need ? 0 : isWish(x) ? 3 : 'gems' in x.need ? 2 : 1);
const sorted = <T extends Piece>(list: readonly T[]): readonly T[] => [...list].sort((a, b) => rank(a) - rank(b));

/** Every drawer with its pieces and their drawings. */
export const DRAWN = {
  kind: sorted(KINDS), marks: sorted(MARKS), eyes: sorted(EYES), mouth: sorted(MOUTHS), hair: sorted(HAIR), hat: sorted([...HATS, WISH_HAT]), glasses: sorted(GLASSES), clothes: sorted([...CLOTHES, WISH_CLOTHES]), back: sorted([...BACKS, WISH_BACK]), hand: sorted([...HANDS, WISH_HAND]), pal: sorted([...PALS, WISH_PAL]), scene: sorted([...SCENES, WISH_SCENE]),
} satisfies Wardrobe['drawers'];

/** The colours a part may have. */
export function dyesOf(tint: TintId, look: Look): readonly Dye[] {
  if (tint === 'body') return (KINDS.find((k) => k.id === look.pieces.kind) ?? KINDS[0]!).dyes;
  return tint === 'hair' ? HAIRS : CLOTHS;
}

const NONE: Record<DrawerId, string> = { kind: 'fox', marks: 'none', eyes: 'dots', mouth: 'smile', hair: 'none', hat: 'none', glasses: 'none', clothes: 'none', back: 'none', hand: 'none', pal: 'none', scene: 'meadow' };
const first: Look = {
  pieces: { ...NONE, clothes: 'shirt' },
  tints: { ...(Object.fromEntries(TINTS.map((t) => [t, 'blue'])) as Record<TintId, string>), body: 'orange', hair: 'chestnut', hat: 'red', back: 'red' },
  stance: 'wave',
};

const set = (id: string, ro: string, en: string, pieces: Outfit['pieces'], tints: Outfit['tints']): Outfit => ({ id, name: { ro, en }, pieces, tints });
const outfits: readonly Outfit[] = [
  set('walker', 'La plimbare', 'Out for a walk', { hat: 'cap', clothes: 'overalls', back: 'rucksack', hand: 'flower', scene: 'meadow' }, { hat: 'red', clothes: 'blue', back: 'orange' }),
  set('ship', 'Pe corabie', 'On the pirate ship', { hat: 'pirate', clothes: 'pirate', hand: 'flag', pal: 'crab', scene: 'sea' }, {}),
  set('magic', 'Noapte de vrajă', 'A night of magic', { hat: 'wizard', clothes: 'pyjamas', back: 'cape', hand: 'lantern', pal: 'bat', scene: 'night' }, { hat: 'purple', clothes: 'navy', back: 'purple' }),
  set('snow', 'Zi cu zăpadă', 'Snow day', { hat: 'beanie', clothes: 'jacket', hand: 'mug', pal: 'snowman', scene: 'winter' }, { hat: 'red', clothes: 'teal' }),
  set('dive', 'La scufundări', 'Going diving', { glasses: 'diver', clothes: 'ring', hand: 'net', pal: 'octopus', scene: 'sea' }, {}),
  set('dance', 'La horă', 'At the village dance', { hat: 'wreath', clothes: 'ie', hand: 'trumpet', pal: 'chick', scene: 'mountains' }, {}),
  set('garden', 'În grădină', 'In the garden', { hat: 'straw', clothes: 'gardener', hand: 'flower', pal: 'butterfly', scene: 'autumn' }, { clothes: 'orange' }),
  set('painter', 'Atelier de pictură', 'Painting studio', { hat: 'beret', glasses: 'round', clothes: 'stripes', hand: 'brush', pal: 'kitten', scene: 'room' }, { hat: 'red', clothes: 'red' }),
  set('match', 'Zi de meci', 'Match day', { clothes: 'football', hand: 'ball', pal: 'puppy', scene: 'playground' }, { clothes: 'green' }),
  set('concert', 'Concert', 'Concert', { hat: 'headphones', glasses: 'sun', clothes: 'hoodie', back: 'guitar', hand: 'microphone', scene: 'city' }, { hat: 'teal', clothes: 'purple' }),
  set('doctor', 'La doctor', 'At the doctor’s', { marks: 'plaster', glasses: 'round', clothes: 'doctor', hand: 'teddy', scene: 'room' }, {}),
  set('stars', 'Spre stele', 'To the stars', { clothes: 'space', back: 'dragonfly', hand: 'flag', pal: 'robot', scene: 'night' }, {}),
];

export const WARDROBE: Wardrobe = { drawers: DRAWN, colours: dyesOf, outfits, first };
