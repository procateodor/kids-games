import type { Alive, Hue, Shape, Text } from './types';

/**
 * The pictures (original drawings, D-203): things of the meadow's world, each made of a few large flat shapes. A
 * picture is written as its pieces in drawing order (what lies on top comes later), every piece by the box it takes
 * in the picture: left, top, width, height, in the picture's own units, and the quarter turns it stands at. No piece
 * is narrower than about a fifth of its picture, so every one is a comfortable thing to hold on a phone. Two pieces
 * either do not overlap at all or one lies wholly on the other (a window on a wall); the tests hold every picture to
 * that. A colour written as a capital letter is free: the run's seed chooses it, so a house is not red every time.
 */

type ShapeCode = 'ci' | 'sq' | 'tr' | 're' | 'ov' | 'ha' | 'st' | 'he' | 'rt' | 'pa';
type HueCode = 'r' | 'o' | 'y' | 'g' | 'b' | 'p' | 'k' | 'n' | 'w' | 's' | 't' | 'A' | 'B' | 'C';
/** A piece as written: shape, colour, left, top, width, height (as it stands), quarter turns (0 when left out). */
export type Row = readonly [shape: ShapeCode, hue: HueCode, x: number, y: number, w: number, h: number, rot?: number];

export interface PictureDef {
  /** Its name as a level's title, and what the friend says once it is whole. */
  name: Text;
  said: Text;
  alive: Alive;
  rows: readonly Row[];
}

export const SHAPE_OF: Record<ShapeCode, Shape> = { ci: 'circle', sq: 'square', tr: 'triangle', re: 'rect', ov: 'oval', ha: 'half', st: 'star', he: 'heart', rt: 'right', pa: 'para' };
export const HUE_OF: Record<Exclude<HueCode, 'A' | 'B' | 'C'>, Hue> = { r: 'red', o: 'orange', y: 'yellow', g: 'green', b: 'blue', p: 'purple', k: 'pink', n: 'brown', w: 'cream', s: 'grey', t: 'teal' };
/** The colours a free piece may take. */
export const FREE_HUES: readonly Hue[] = ['red', 'orange', 'yellow', 'blue', 'purple', 'pink', 'teal'];

const pic = (ro: string, en: string, saidRo: string, saidEn: string, alive: Alive, rows: Row[]): PictureDef => ({ name: { ro, en }, said: { ro: saidRo, en: saidEn }, alive, rows });

export const PICTURES: Record<string, PictureDef> = {
  /* ---- unit 1: circle, square, triangle ---- */
  house: pic('Căsuța', 'The Little House', 'E o căsuță!', 'It’s a little house!', 'grow', [['tr', 'r', 0, 0, 8, 3.5], ['sq', 'A', 1, 3.5, 6, 6]]),
  tree: pic('Copacul', 'The Tree', 'E un copac!', 'It’s a tree!', 'sway', [['ci', 'g', 0, 0, 6, 6], ['sq', 'n', 1.75, 6, 2.5, 2.5]]),
  icecream: pic('Înghețata', 'The Ice Cream', 'E o înghețată!', 'It’s an ice cream!', 'grow', [['ci', 'k', 0.5, 0, 5, 5], ['tr', 'o', 0.5, 5, 5, 4.5, 2]]),
  fish: pic('Peștișorul', 'The Little Fish', 'E un peștișor!', 'It’s a little fish!', 'swim', [['ci', 'A', 0, 0, 6, 6], ['tr', 'B', 6, 1, 3.5, 4, 3]]),
  caterpillar: pic('Omida', 'The Caterpillar', 'E o omidă!', 'It’s a caterpillar!', 'wiggle', [['ci', 'y', 0, 0, 4, 4], ['ci', 'g', 4, 1, 3, 3], ['ci', 'g', 7, 1, 3, 3]]),
  cart: pic('Căruța', 'The Cart', 'E o căruță!', 'It’s a cart!', 'roll', [['sq', 'A', 1.5, 0, 6, 6], ['ci', 's', 1, 6, 3, 3], ['ci', 's', 5, 6, 3, 3]]),
  cat: pic('Pisica', 'The Cat', 'E o pisică!', 'It’s a cat!', 'hop', [['sq', 'o', 1, 2.8, 6.5, 6.5], ['tr', 'o', 1, 0, 2.8, 2.8], ['tr', 'o', 4.7, 0, 2.8, 2.8]]),
  meadow: pic('Poiana', 'The Meadow', 'E poiana!', 'It’s the meadow!', 'grow',
    [['tr', 'r', 0, 2.5, 5.5, 2.5], ['sq', 'A', 0.5, 5, 4.5, 4.5], ['ci', 'y', 7, 0, 3, 3], ['ci', 'g', 6, 3.5, 4, 4], ['sq', 'n', 7, 7.5, 2, 2]]),

  /* ---- unit 2: rectangle, oval, half-circle, star, heart ---- */
  train: pic('Trenulețul', 'The Little Train', 'E un trenuleț!', 'It’s a little train!', 'roll',
    [['sq', 'B', 0, 0.5, 4.5, 4.5], ['re', 'A', 4.5, 2.5, 5.5, 2.5], ['sq', 'o', 7, 0.5, 2, 2], ['ci', 's', 0.75, 5, 3, 3], ['ci', 's', 5.75, 5, 3, 3]]),
  butterfly: pic('Fluturele', 'The Butterfly', 'E un fluture!', 'It’s a butterfly!', 'flap',
    [['ov', 'n', 4, 1, 2, 7], ['ci', 'A', 0, 0, 4, 4], ['ci', 'A', 6, 0, 4, 4], ['ci', 'B', 0.5, 4.3, 3.4, 3.4], ['ci', 'B', 6.1, 4.3, 3.4, 3.4]]),
  mushroom: pic('Ciuperca', 'The Mushroom', 'E o ciupercă!', 'It’s a mushroom!', 'grow',
    [['ha', 'r', 0, 0, 9, 4.5], ['re', 'w', 3, 4.5, 3, 4], ['ci', 'w', 1.6, 1.9, 2, 2], ['ci', 'w', 5.6, 1, 2, 2]]),
  firstar: pic('Bradul cu stea', 'The Fir with a Star', 'E un brad cu stea!', 'It’s a fir tree with a star!', 'sway',
    [['st', 'y', 3.25, 0, 2.5, 2.5], ['tr', 'g', 0.5, 2.5, 8, 5], ['sq', 'n', 3.5, 7.5, 2, 2], ['ci', 'r', 2.3, 5.4, 2, 2], ['ci', 'r', 4.7, 5.4, 2, 2]]),
  flower: pic('Floarea', 'The Flower', 'E o floare!', 'It’s a flower!', 'sway',
    [['he', 'k', 2, 0, 6, 4.5], ['re', 'g', 4, 4.5, 2, 5], ['ov', 't', 0.5, 6, 3.5, 2], ['ov', 't', 6, 6, 3.5, 2]]),
  snail: pic('Melcul', 'The Snail', 'E un melc!', 'It’s a snail!', 'wiggle',
    [['re', 'A', 0, 6.5, 9, 2.5], ['ci', 'B', 1, 1, 5.5, 5.5], ['ci', 'o', 2.5, 2.5, 2.5, 2.5], ['ci', 'y', 6.5, 3.5, 3, 3]]),
  boat: pic('Barca', 'The Boat', 'E o barcă!', 'It’s a boat!', 'bob',
    [['ha', 'r', 0, 5.5, 10, 4, 2], ['re', 'n', 4, 0.5, 2, 5], ['tr', 'A', 6, 1, 3.5, 4, 1], ['tr', 'B', 1.5, 2, 2.5, 3, 3]]),
  garden: pic('Grădina', 'The Garden', 'E grădina!', 'It’s the garden!', 'sway',
    [['ci', 'k', 0, 0.5, 4, 4], ['re', 'g', 1, 4.5, 2, 5], ['ha', 'r', 5, 5, 5, 2.5], ['sq', 'w', 6.5, 7.5, 2, 2], ['ci', 'y', 7.5, 0, 2.5, 2.5], ['he', 'p', 4.4, 1.8, 2.6, 2.6]]),

  /* ---- unit 3: by shape alone ---- */
  bird: pic('Pasărea', 'The Bird', 'E o pasăre!', 'It’s a bird!', 'hop',
    [['ci', 'A', 0, 3.2, 6, 6], ['ci', 'A', 4.65, 1.35, 3.2, 3.2], ['tr', 'o', 7.85, 1.95, 2, 2, 1], ['ov', 'B', 1.5, 5.4, 3, 2]]),
  frog: pic('Broscuța', 'The Little Frog', 'E o broscuță!', 'It’s a little frog!', 'hop',
    [['ov', 'g', 0.5, 3, 9, 5.5], ['ci', 'g', 1.6, 0.1, 3, 3], ['ci', 'g', 5.4, 0.1, 3, 3], ['ov', 'y', 3, 4.8, 4, 2.6]]),
  home: pic('Casa', 'The House', 'E o casă!', 'It’s a house!', 'grow',
    [['tr', 'r', 0.5, 0.8, 8, 3.2], ['sq', 'A', 1.75, 4, 5.5, 5.5], ['re', 'n', 2.25, 6.5, 2, 3], ['ci', 'b', 4.85, 5, 2, 2]]),
  scarecrow: pic('Sperietoarea', 'The Scarecrow', 'E o sperietoare!', 'It’s a scarecrow!', 'sway',
    [['tr', 'r', 3, 0, 4, 2.5], ['ci', 'y', 3.5, 2.5, 3, 3], ['sq', 'b', 3, 5.5, 4, 4], ['re', 'n', 0, 5.5, 3, 2], ['re', 'n', 7, 5.5, 3, 2]]),
  bee: pic('Albina', 'The Bee', 'E o albină!', 'It’s a bee!', 'bob',
    [['ov', 'y', 2, 4, 6, 4.5], ['ci', 'w', 2, 1, 3, 3], ['ci', 'w', 5, 1, 3, 3], ['tr', 'n', 0, 5.25, 2, 2, 3], ['ci', 'n', 8, 5.25, 2, 2]]),
  tulip: pic('Laleaua', 'The Tulip', 'E o lalea!', 'It’s a tulip!', 'sway',
    [['ha', 'k', 2.5, 2.2, 5, 3, 2], ['tr', 'k', 2.5, 0, 2.5, 2.2], ['tr', 'k', 5, 0, 2.5, 2.2], ['re', 'g', 4, 5.2, 2, 4.3], ['ov', 't', 6, 6.5, 3.6, 2.2]]),
  sandcastle: pic('Castelul de nisip', 'The Sandcastle', 'E un castel de nisip!', 'It’s a sandcastle!', 'grow',
    [['re', 'y', 1.5, 5, 7, 4.5], ['sq', 'o', 1.5, 2.8, 2.2, 2.2], ['sq', 'o', 6.3, 2.8, 2.2, 2.2], ['tr', 'r', 1.3, 0.6, 2.6, 2.2], ['tr', 'r', 6.1, 0.6, 2.6, 2.2]]),
  yard: pic('Curtea', 'The Yard', 'E curtea casei!', 'It’s the yard!', 'grow',
    [['tr', 'r', 0, 3, 5, 2.5], ['sq', 'A', 0.5, 5.5, 4, 4], ['re', 'n', 1.5, 7, 2, 2.5], ['tr', 'g', 5.5, 2.5, 4.5, 5], ['sq', 'n', 6.75, 7.5, 2, 2], ['ci', 'y', 0.5, 0, 2.6, 2.6], ['ov', 'w', 4, 0, 4.5, 2.2]]),

  /* ---- unit 4: big and small ---- */
  snowman: pic('Omul de zăpadă', 'The Snowman', 'E un om de zăpadă!', 'It’s a snowman!', 'hop', [['ci', 'w', 1.25, 0, 2, 2], ['ci', 'w', 0.75, 2, 3, 3], ['ci', 'w', 0, 5, 4.5, 4.5]]),
  tower: pic('Turnul', 'The Tower', 'E un turn!', 'It’s a tower!', 'grow', [['sq', 'A', 1, 0, 2.2, 2.2], ['sq', 'A', 0.55, 2.2, 3.1, 3.1], ['sq', 'A', 0, 5.3, 4.2, 4.2]]),
  fir: pic('Bradul', 'The Fir Tree', 'E un brad!', 'It’s a fir tree!', 'sway', [['tr', 'g', 1.7, 0, 3, 2.2], ['tr', 'g', 0.9, 2.2, 4.6, 2.4], ['tr', 'g', 0, 4.6, 6.4, 2.6], ['sq', 'n', 2.2, 7.2, 2, 2]]),
  bear: pic('Ursulețul', 'The Little Bear', 'E un ursuleț!', 'It’s a little bear!', 'hop', [['ci', 'n', 1.5, 2.5, 7, 7], ['ci', 'n', 0.5, 0.5, 3, 3], ['ci', 'n', 6.5, 0.5, 3, 3], ['ov', 'w', 3.25, 6, 3.5, 2.6]]),
  mushrooms: pic('Ciupercile', 'The Mushrooms', 'Sunt două ciuperci!', 'They’re two mushrooms!', 'grow', [['ha', 'r', 0, 1.5, 6, 3], ['re', 'w', 2, 4.5, 2, 5], ['ha', 'r', 6, 4.6, 4, 2], ['re', 'w', 7, 6.6, 2, 2.9]]),
  nightsky: pic('Cerul nopții', 'The Night Sky', 'E cerul nopții!', 'It’s the night sky!', 'grow', [['st', 'y', 0.2, 4, 5, 5], ['st', 'y', 5.6, 5.8, 3.4, 3.4], ['st', 'y', 6.6, 2.4, 2.2, 2.2], ['ci', 'w', 1, 0, 3.4, 3.4]]),
  fox: pic('Vulpea', 'The Fox', 'E o vulpe!', 'It’s a fox!', 'hop', [['tr', 'o', 1, 3, 8, 6.5, 2], ['tr', 'o', 1, 0.2, 2.8, 2.8], ['tr', 'o', 6.2, 0.2, 2.8, 2.8], ['tr', 'n', 4, 6.3, 2, 2, 2]]),
  winter: pic('Iarna', 'Winter', 'E iarnă!', 'It’s winter!', 'grow',
    [['ci', 'w', 0.5, 5.5, 4, 4], ['ci', 'w', 1, 2.5, 3, 3], ['ci', 'w', 1.5, 0.5, 2, 2], ['tr', 'g', 5.6, 1, 3.4, 3], ['tr', 'g', 4.8, 4, 5, 3.5], ['sq', 'n', 6.3, 7.5, 2, 2], ['st', 'y', 3.6, 0, 2.2, 2.2]]),

  /* ---- unit 5: pieces that lie turned ---- */
  umbrella: pic('Umbrela', 'The Umbrella', 'E o umbrelă!', 'It’s an umbrella!', 'sway', [['ha', 'A', 0.5, 0.5, 8, 4], ['re', 'n', 3.5, 4.5, 2, 4.5], ['ci', 'b', 0.75, 5.5, 2, 2], ['ci', 'b', 6.25, 5.5, 2, 2]]),
  goldfish: pic('Peștele auriu', 'The Goldfish', 'E un pește auriu!', 'It’s a goldfish!', 'swim', [['ov', 'o', 0, 2, 6.5, 5], ['tr', 'y', 6.5, 2.5, 3, 4, 3], ['tr', 'y', 2, 0, 2.5, 2], ['tr', 'y', 2, 7, 2.5, 2, 2]]),
  sun: pic('Soarele', 'The Sun', 'E soarele!', 'It’s the sun!', 'spin',
    [['ci', 'y', 2.4, 2.4, 4, 4], ['tr', 'o', 3.4, 0, 2, 2.4], ['tr', 'o', 6.4, 3.4, 2.4, 2, 1], ['tr', 'o', 3.4, 6.4, 2, 2.4, 2], ['tr', 'o', 0, 3.4, 2.4, 2, 3]]),
  moth: pic('Fluturele mare', 'The Big Butterfly', 'E un fluture mare!', 'It’s a big butterfly!', 'flap',
    [['ov', 'n', 4, 1.25, 2, 6.5], ['ha', 'A', 0.5, 0.5, 3.5, 4.5, 3], ['ha', 'A', 6, 0.5, 3.5, 4.5, 1], ['ha', 'B', 1.2, 5, 2.8, 3.4, 3], ['ha', 'B', 6, 5, 2.8, 3.4, 1]]),
  clover: pic('Trifoiul', 'The Clover', 'E un trifoi cu patru foi!', 'It’s a four-leaf clover!', 'sway',
    [['he', 'g', 3.5, 0.2, 3, 3], ['he', 'g', 5.3, 2, 3, 3, 1], ['he', 'g', 3.5, 3.8, 3, 3, 2], ['he', 'g', 1.7, 2, 3, 3, 3], ['re', 't', 4, 6.8, 2, 2.7]]),
  pinwheel: pic('Morișca', 'The Pinwheel', 'E o morișcă!', 'It’s a pinwheel!', 'sway',
    [['rt', 'r', 5, 0.5, 2.5, 2.5, 3], ['rt', 'y', 5, 3, 2.5, 2.5, 0], ['rt', 'b', 2.5, 3, 2.5, 2.5, 1], ['rt', 'g', 2.5, 0.5, 2.5, 2.5, 2], ['re', 'n', 4, 5.5, 2, 4]]),
  rocket: pic('Racheta', 'The Rocket', 'E o rachetă!', 'It’s a rocket!', 'hop',
    [['tr', 'r', 3, 0, 4, 3], ['re', 'A', 3, 3, 4, 4.5], ['rt', 'B', 1, 5.5, 2, 2, 3], ['rt', 'B', 7, 5.5, 2, 2, 0], ['ci', 'b', 4, 4, 2, 2], ['tr', 'o', 4, 7.5, 2, 2, 2]]),
  lake: pic('Lacul', 'The Lake', 'E lacul!', 'It’s the lake!', 'bob',
    [['ha', 'r', 0, 4.5, 6, 2.5, 2], ['tr', 'A', 0.3, 0.5, 2.6, 4], ['tr', 'k', 3, 1.5, 2.6, 3], ['ci', 'y', 7.5, 0, 2.5, 2.5], ['ov', 'B', 3.5, 7.2, 4, 2.3], ['tr', 'B', 7.5, 7.2, 2, 2.3, 3], ['ci', 'b', 0.5, 7.3, 2, 2]]),

  /* ---- unit 6: nearly the same ---- */
  longtrain: pic('Trenul lung', 'The Long Train', 'E un tren lung!', 'It’s a long train!', 'roll',
    [['re', 'A', 0, 2.9, 3.6, 3], ['sq', 'B', 3.8, 2.9, 3, 3], ['sq', 'C', 7, 2.9, 3, 3], ['ci', 's', 0.8, 5.9, 2, 2], ['ci', 's', 4.3, 5.9, 2, 2], ['ci', 's', 7.5, 5.9, 2, 2], ['ci', 'w', 0.7, 0.5, 2.4, 2.4]]),
  nest: pic('Cuibul', 'The Nest', 'E un cuib cu ouă!', 'It’s a nest with eggs!', 'grow',
    [['ha', 'n', 0.5, 5, 9, 4, 2], ['ov', 'w', 1.4, 2, 2.4, 3], ['ci', 'b', 3.9, 2.4, 2.6, 2.6], ['ov', 'w', 6.6, 2, 2.4, 3], ['ov', 't', 0, 0, 3.6, 2], ['ov', 't', 6.4, 0, 3.6, 2]]),
  truck: pic('Camionul', 'The Truck', 'E un camion!', 'It’s a truck!', 'roll',
    [['re', 'A', 0, 2, 6, 4], ['sq', 'r', 6.2, 2.5, 3.5, 3.5], ['sq', 'b', 7.2, 3, 2, 2], ['ci', 's', 0.8, 6, 2.6, 2.6], ['ci', 's', 6.6, 6, 2.6, 2.6], ['sq', 'y', 0.4, 2.8, 2.4, 2.4], ['re', 'o', 3, 2.8, 2.8, 2.4]]),
  ladybird: pic('Buburuza', 'The Ladybird', 'E o buburuză!', 'It’s a ladybird!', 'wiggle',
    [['ci', 'r', 2.8, 1, 7.2, 7.2], ['ci', 'n', 0.2, 3.3, 2.6, 2.6], ['ci', 'n', 4.4, 2.4, 2, 2], ['ov', 'n', 6.8, 2.4, 2.5, 2], ['ci', 'n', 4.4, 5.2, 2, 2], ['ov', 'n', 6.6, 5.2, 2.5, 2]]),
  bighouse: pic('Casa mare', 'The Big House', 'E o casă mare!', 'It’s a big house!', 'grow',
    [['tr', 'r', 0, 0.5, 10, 3], ['re', 'A', 1, 3.5, 8, 6], ['re', 'n', 3.9, 6.3, 2.2, 3.2], ['sq', 'b', 1.6, 4.2, 2.2, 2.2], ['re', 'b', 6.1, 4.2, 2.7, 2.2], ['ci', 'b', 4, 1.4, 2, 2]]),
  tup: pic('Țup', 'Țup', 'E Țup, iepurașul!', 'It’s Țup the rabbit!', 'hop',
    [['ci', 'w', 2, 3.5, 6, 6], ['ov', 'w', 2.4, 0.25, 2.2, 3.6], ['ov', 'w', 5.4, 0.25, 2.2, 3.6], ['ci', 'n', 2.9, 4.6, 2, 2], ['ci', 'n', 5.1, 4.6, 2, 2], ['ov', 'k', 3.75, 7, 2.5, 2]]),
  basket: pic('Coșul cu fructe', 'The Fruit Basket', 'E un coș cu fructe!', 'It’s a basket of fruit!', 'grow',
    [['ha', 'n', 0.5, 5.5, 9, 4, 2], ['ci', 'r', 0.8, 2.9, 2.6, 2.6], ['ov', 'p', 3.5, 2.5, 2.5, 3], ['ci', 'o', 6.2, 2.9, 2.6, 2.6], ['ci', 'k', 2.2, 0.6, 2.2, 2.2], ['ov', 'y', 4.8, 0.7, 3.4, 2.2]]),
  town: pic('Orășelul', 'The Little Town', 'E un orășel!', 'It’s a little town!', 'grow',
    [['sq', 'A', 0, 6.5, 3, 3], ['tr', 'r', 0, 4.3, 3, 2.2], ['re', 'B', 3.3, 6.5, 3.6, 3], ['tr', 'r', 3.3, 4.3, 3.6, 2.2], ['ci', 'g', 7.2, 4.2, 2.8, 2.8], ['re', 'n', 7.6, 7, 2, 2.5], ['ci', 'y', 0.5, 0.5, 2.4, 2.4], ['ov', 'w', 4, 0.8, 3.4, 2.2]]),

  /* ---- unit 7: shadows ---- */
  duck: pic('Rățușca', 'The Duckling', 'E o rățușcă!', 'It’s a duckling!', 'bob', [['ha', 'y', 0.5, 5, 7.5, 4, 2], ['ci', 'y', 5, 1.5, 3.5, 3.5], ['tr', 'o', 8.5, 2.25, 2, 2, 1], ['rt', 'y', 0.5, 3, 2, 2, 0]]),
  whale: pic('Balena', 'The Whale', 'E o balenă!', 'It’s a whale!', 'bob', [['ha', 'b', 0, 2.6, 7.5, 4.6], ['re', 't', 0, 7.2, 10, 2.3], ['tr', 'b', 7.5, 5, 2.5, 2.2, 3], ['he', 'k', 2.45, 0, 2.6, 2.6]]),
  ship: pic('Corabia', 'The Sailing Ship', 'E o corabie!', 'It’s a sailing ship!', 'bob', [['ha', 'r', 0.5, 6, 9, 3.5, 2], ['re', 'n', 4.5, 0.5, 2, 5.5], ['rt', 'A', 6.5, 3, 3, 3, 0], ['rt', 'B', 2.1, 3.6, 2.4, 2.4, 3]]),
  lighthouse: pic('Farul', 'The Lighthouse', 'E un far!', 'It’s a lighthouse!', 'grow',
    [['tr', 'r', 3.25, 0, 3.5, 2], ['sq', 'y', 3.75, 2, 2.5, 2.5], ['re', 'w', 3.5, 4.5, 3, 5], ['ha', 's', 0, 7.5, 3.5, 2], ['ha', 's', 6.5, 7.5, 3.5, 2]]),
  puppy: pic('Cățelul', 'The Puppy', 'E un cățel!', 'It’s a puppy!', 'hop', [['re', 'n', 1.5, 4, 6, 3], ['re', 'w', 1.5, 7, 2, 2.5], ['re', 'w', 5.5, 7, 2, 2.5], ['sq', 'n', 6.5, 1, 3, 3], ['tr', 'n', 0.5, 2, 2, 2]]),
  robot: pic('Robotul', 'The Robot', 'E un robot de jucărie!', 'It’s a toy robot!', 'wiggle',
    [['sq', 'b', 3.5, 0, 3, 3], ['re', 'r', 2.5, 3, 5, 3.5], ['re', 'y', 0.5, 3, 2, 3.2], ['re', 'y', 7.5, 3, 2, 3.2], ['sq', 's', 2.6, 6.5, 2.3, 2.3], ['sq', 's', 5.1, 6.5, 2.3, 2.3]]),
  crown: pic('Coroana', 'The Crown', 'E o coroană!', 'It’s a crown!', 'grow',
    [['re', 'y', 1, 6, 8, 3], ['tr', 'y', 1, 3.4, 2.6, 2.6], ['tr', 'y', 3.7, 3.4, 2.6, 2.6], ['tr', 'y', 6.4, 3.4, 2.6, 2.6], ['ci', 'r', 1.3, 1.4, 2, 2], ['ci', 'r', 4, 1.4, 2, 2], ['ci', 'r', 6.7, 1.4, 2, 2]]),
  castle: pic('Castelul', 'The Castle', 'E un castel!', 'It’s a castle!', 'grow',
    [['re', 's', 0, 3, 2.5, 6.5], ['re', 's', 7.5, 3, 2.5, 6.5], ['re', 'y', 2.5, 5.5, 5, 4], ['tr', 'r', 0, 0.5, 2.5, 2.5], ['tr', 'r', 7.5, 0.5, 2.5, 2.5], ['sq', 's', 3.75, 3, 2.5, 2.5], ['tr', 'r', 3.75, 0.5, 2.5, 2.5]]),

  /* ---- unit 8: tangram ---- */
  thouse: pic('Căsuța din triunghiuri', 'The Triangle House', 'E o căsuță!', 'It’s a little house!', 'grow', [['rt', 'r', 1, 1, 3, 3, 3], ['rt', 'r', 4, 1, 3, 3, 0], ['sq', 'A', 2, 4, 4, 4]]),
  tboat: pic('Bărcuța', 'The Little Boat', 'E o bărcuță!', 'It’s a little boat!', 'bob', [['rt', 'b', 2, 6, 2, 2, 2], ['sq', 'b', 4, 6, 2, 2], ['rt', 'b', 6, 6, 2, 2, 1], ['rt', 'A', 4, 2, 4, 4, 0]]),
  tfish: pic('Peștele colțuros', 'The Pointy Fish', 'E un pește!', 'It’s a fish!', 'swim',
    [['rt', 'o', 0, 2.5, 2, 2, 3], ['rt', 'o', 0, 4.5, 2, 2, 2], ['sq', 'y', 2, 2.5, 4, 4], ['rt', 'o', 6, 2.5, 2, 2, 3], ['rt', 'o', 6, 4.5, 2, 2, 2]]),
  tcat: pic('Motanul', 'The Tomcat', 'E un motan!', 'It’s a tomcat!', 'hop',
    [['sq', 'o', 5, 2, 4, 4], ['rt', 'o', 5, 0, 2, 2, 0], ['rt', 'o', 7, 0, 2, 2, 3], ['rt', 'o', 0, 4.5, 5, 5, 3], ['pa', 'n', 5, 7.5, 4, 2, 0]]),
  tpeaks: pic('Munții', 'The Mountains', 'Sunt munții!', 'They’re the mountains!', 'grow',
    [['rt', 'g', 0, 3.5, 3, 3, 3], ['rt', 'g', 3, 3.5, 3, 3, 0], ['rt', 't', 6, 4.5, 2, 2, 3], ['rt', 't', 8, 4.5, 2, 2, 0], ['sq', 'y', 6.5, 1, 2.2, 2.2]]),
  tbutterfly: pic('Fluturele colțuros', 'The Pointy Butterfly', 'E un fluture!', 'It’s a butterfly!', 'flap',
    [['rt', 'p', 0, 1, 4, 4, 0], ['rt', 'p', 6, 1, 4, 4, 3], ['rt', 'k', 1, 5, 3, 3, 1], ['rt', 'k', 6, 5, 3, 3, 2], ['sq', 'n', 4, 3, 2, 2], ['sq', 'n', 4, 5, 2, 2]]),
  tfir: pic('Bradul înalt', 'The Tall Fir', 'E un brad înalt!', 'It’s a tall fir tree!', 'sway',
    [['rt', 'g', 3, 0, 2, 2, 3], ['rt', 'g', 5, 0, 2, 2, 0], ['rt', 'g', 2.5, 2, 2.5, 2.5, 3], ['rt', 'g', 5, 2, 2.5, 2.5, 0], ['rt', 'g', 2, 4.5, 3, 3, 3], ['rt', 'g', 5, 4.5, 3, 3, 0], ['sq', 'n', 4, 7.5, 2, 2]]),
  tmeadow: pic('Poiana din bucățele', 'The Meadow of Bits', 'E poiana!', 'It’s the meadow!', 'grow',
    [['sq', 'A', 0.5, 6.5, 3, 3], ['rt', 'r', 0, 4.5, 2, 2, 3], ['rt', 'r', 2, 4.5, 2, 2, 0], ['rt', 'g', 5, 3, 2.5, 2.5, 3], ['rt', 'g', 7.5, 3, 2.5, 2.5, 0], ['sq', 'n', 6.5, 5.5, 2, 2], ['pa', 't', 4.5, 7.5, 5.5, 2, 0], ['sq', 'y', 4.4, 0.5, 2.2, 2.2]]),
};
