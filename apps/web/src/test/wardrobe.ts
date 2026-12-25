import type { Colour, DrawerId, Look, Need, Piece, Wardrobe } from '@/avatar/types';

/** A wardrobe of a few pieces for the tests of what is done with one: the real one (avatar/catalog) grows and changes. */
const piece = (id: string, need?: Need): Piece => ({ id, name: { ro: id, en: id }, ...(need ? { need } : { tinted: true }) });
const colour = (id: string): Colour => ({ id, name: { ro: id, en: id }, swatch: '#123456' });

const drawers: Record<DrawerId, readonly Piece[]> = {
  kind: [piece('fox'), piece('frog'), piece('child')],
  marks: [piece('freckles'), piece('stripes')],
  eyes: [piece('dots'), piece('round')],
  mouth: [piece('smile'), piece('teeth')],
  hair: [piece('bob'), piece('curls')],
  hat: [piece('cap'), piece('beanie'), piece('helmet', { game: 'racheta', stars: 6 }), piece('crown', { stars: 20 })],
  glasses: [piece('round'), piece('sun'), piece('threeD', { gems: 60 })],
  clothes: [piece('shirt'), piece('coat'), piece('apron', { game: 'baia', stars: 6 })],
  back: [piece('cape'), piece('wings'), piece('jetpack', { game: 'bolidul', stars: 6 })],
  hand: [piece('flower'), piece('kite')],
  pal: [piece('chick'), piece('mole', { game: 'cartitele', stars: 6 })],
  scene: [piece('meadow'), piece('beach')],
};
const BODY: Record<string, string[]> = { fox: ['orange', 'grey', 'blue'], frog: ['green', 'blue', 'yellow'], child: ['skin1', 'skin2', 'skin3'] };
const CLOTH = ['red', 'blue', 'green', 'yellow'];

export const testWardrobe: Wardrobe = {
  drawers,
  colours: (tint, look) => (tint === 'body' ? BODY[look.pieces.kind] ?? BODY.fox! : tint === 'hair' ? ['brown', 'black'] : CLOTH).map(colour),
  outfits: [
    { id: 'gardener', name: { ro: 'Grădinar', en: 'Gardener' }, pieces: { hat: 'cap', clothes: 'coat', hand: 'flower' }, tints: { hat: 'yellow', clothes: 'green' } },
    { id: 'hero', name: { ro: 'Erou', en: 'Hero' }, pieces: { back: 'cape', glasses: 'round' } },
  ],
  first: {
    pieces: { kind: 'fox', marks: 'none', eyes: 'dots', mouth: 'smile', hair: 'none', hat: 'none', glasses: 'none', clothes: 'shirt', back: 'none', hand: 'none', pal: 'none', scene: 'meadow' },
    tints: { body: 'orange', hair: 'brown', hat: 'red', clothes: 'blue', back: 'red' },
    stance: 'wave',
  },
};

/** The first look with some of it changed. */
export const lookWith = (pieces: Partial<Look['pieces']> = {}, tints: Partial<Look['tints']> = {}): Look => ({
  ...testWardrobe.first, pieces: { ...testWardrobe.first.pieces, ...pieces }, tints: { ...testWardrobe.first.tints, ...tints },
});
