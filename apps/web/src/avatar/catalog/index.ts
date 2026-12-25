import { TINTS, type DrawerId, type Look, type Outfit, type TintId, type Wardrobe } from '../types';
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

/** Every drawer with its pieces and their drawings. */
export const DRAWN = {
  kind: KINDS, marks: MARKS, eyes: EYES, mouth: MOUTHS, hair: HAIR, hat: HATS, glasses: GLASSES, clothes: CLOTHES, back: BACKS, hand: HANDS, pal: PALS, scene: SCENES,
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

const outfits: readonly Outfit[] = [
  { id: 'walker', name: { ro: 'La plimbare', en: 'Out for a walk' }, pieces: { hat: 'cap', clothes: 'overalls', back: 'rucksack', hand: 'flower' }, tints: { hat: 'red', clothes: 'blue', back: 'orange' } },
];

export const WARDROBE: Wardrobe = { drawers: DRAWN, colours: dyesOf, outfits, first };
