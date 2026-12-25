import type { Pt } from '@poiana/ui';
import { FURS, SKINS, type Dye } from './colours';
import { INK, b, both, e, l, many, o, p, piece, type Art, type Item } from './draw';

/*
 * Who it can be. All of them have the same head (a soft box, 32 to 88 across, 30 to 78 down), the same body, arms and
 * feet, so whatever is worn fits every one; what tells them apart stands round the head and behind the body, where a
 * picture of 32 pixels still shows it.
 */

/** The body every kind has under its head. */
export const TORSO = 'M47 74h26c6 7 8.5 15 8.5 23.5q0 6.5-7 6.5h-29q-7 0-7-6.5C38.5 89 41 81 47 74Z';

/** The square round most heads; a kind with wide ears has its own `box`. */
export const KIND_BOX = [14, 6, 92] as const;

export interface KindArt {
  /** Its colours, the most natural first. */
  dyes: readonly Dye[];
  /** The head's own shape, where it is not the soft box. */
  head?: Art;
  /** On the head, under the face: a mask, a muzzle, a nose. */
  face: Art;
  /** The left ear (the right one is its mirror), behind the head, and where it turns. */
  ear?: { at: Pt; art: Art };
  /** Behind the head and the body, tilting with the head: a frill, a fleece. */
  ruff?: Art;
  /** What grows from the brow, over hair and hats (a horn). */
  horn?: Art;
  /** Its own mane, in the colour of the hair, until it gets a head of hair. */
  mane?: { back?: Art; front?: Art };
  /** Behind the body, on the right. */
  tail?: Art;
  /** On the body, under the clothes: a belly. */
  belly?: Art;
  /** Arms and feet, where they are not the body's darker tone. */
  paw?: (d: Parameters<Art>[0]) => string;
  cheeks: string;
  /** No paler muzzle lies under its mouth. */
  bare?: true;
  /** Where the mouth sits, when a trunk is in its way. */
  mouth?: Pt;
}

/** The furs, with the kind's own first. */
const own = (...first: string[]): readonly Dye[] => [...first.map((id) => FURS.find((f) => f.id === id)!), ...FURS.filter((f) => !first.includes(f.id))];
const ROSY = '#ff7d6b';
const HORN = '#fff0cf';
const HORN_D = '#e3c48f';
const NOSE = '#5a4048';
const belly: Art = ({ body }) => e(60, 96, 12.5, 9.5, body.l);
/** A soft fringe along a line: a row of round dots that touch. */
const fringe = (d: string, c: string) => <path d={d} fill="none" stroke={c} strokeWidth={9.5} strokeLinecap="round" strokeDasharray="0.1 5.6" />;
/** A small dark nose with soft corners. */
const nose = (y: number, w = 3.6, fill = INK) => p(`M${60 - w} ${y - 1.6}q0-1.8 1.8-1.8h${2 * w - 3.6}q1.8 0 1.8 1.8 0 2.6-${w} 4.6-${w}-2-${w}-4.6Z`, fill);

export const KINDS: readonly Item<KindArt>[] = [
  piece('child', 'Copil', 'Child', { bare: true,
    dyes: SKINS, cheeks: ROSY,
    ear: { at: [33, 58], art: ({ body }) => <>{o(32, 58.5, 5.8, body.c)}{o(31.3, 58.5, 2.7, body.d)}</> },
    face: ({ body }) => l('M58.4 63q1.6 1.5 3.2 0', body.d, 2.3),
  }),
  piece('fox', 'Vulpe', 'Fox', {
    dyes: own('orange'), cheeks: ROSY, belly,
    ear: { at: [42, 38], art: ({ body }) => <>{p('M35 50 31.5 16q0-3.5 3-2L56 33Z', body.c)}{p('M32.2 23l-.7-7q0-3.5 3-2l8 7q-5 4.5-10.3 2Z', INK)}{p('M37.5 42l-1.3-14 9.8 8.5Z', body.l)}</> },
    face: ({ body }) => <>{both(p('M60 73C50 79 33 75 32 57c5-1 8-7 14-8 8-1 11 6 14 13Z', body.l))}{nose(63)}</>,
    tail: ({ body }) => <>{p('M70 104c14 3 32-2 33-20 .5-9-5-15-8-20-5 6-13 10-14 20-.5 7-4 11-11 13Z', body.c)}{p('M103.4 83c.3-8.5-5.2-14.5-8.4-19.8-3.5 4.8-8.5 8-11.5 12.8q5-1.5 8 2.5t11.9 4.5Z', body.l)}</>,
  }),
  piece('dog', 'Cățel', 'Puppy', {
    dyes: own('sand', 'brown'), cheeks: ROSY, belly,
    ear: { at: [38, 36], art: ({ body }) => p('M46 31C33 27 19 36 18 54c-.5 9 3 14 8 14 6 0 8-6 8-13 0-6 4-10 12-14Z', body.d) },
    face: ({ body }) => <>{e(71.5, 55.5, 10.5, 12, body.d)}{e(60, 68, 13, 9.5, body.l)}{nose(63, 4.6)}</>,
    tail: ({ body }) => <>{l('M78 99q15 2 16-17', body.c, 7.5)}{l('M93.8 85v-3', body.l, 7.5)}</>,
  }),
  piece('cat', 'Pisică de pădure', 'Forest cat', {
    dyes: own('grey', 'night'), cheeks: '#ff8fa8', belly,
    ear: { at: [42, 38], art: ({ body }) => <>{p('M33 50 32 24c0-6-1-9-3-13 6 1 9 5 11 9L57 33Z', body.c)}{p('M32.2 27c.1-7-.7-11-3.2-16 6 1 9 5 11 9l2.5 2q-6 5.5-10.3 5Z', body.d)}{p('M37 43l-1-12 10.5 6.5Z', '#ffb3c1')}</> },
    ruff: ({ body }) => both(p('M40 54 20 62q-1 1 .5 1.5l6 2-6 6.5q-1 1.5 1 1.5l8-.5-.5 5.5q0 1.5 1.5 1L48 76Z', body.l)),
    face: ({ body }) => <>{both(<>{e(54.5, 69, 8, 6.5, body.l)}{p('M32.3 60q5-2 8 3t0 9q-5-3-8-12Z', body.l)}</>)}{nose(64, 3.2, '#ff7a94')}</>,
    tail: ({ body }) => <>{l('M78 100c18 4 20-10 17-22', body.c, 10.5)}{l('M91.5 95.3l1.6-1.3M96 87.5l.2-1.5M95.3 79.5l-.4-2', body.d, 10.6)}</>,
  }),
  piece('deer', 'Cerb', 'Deer', { box: [9, 3, 102],
    dyes: own('brown', 'sand'), cheeks: ROSY, belly,
    ear: { at: [36, 48], art: ({ body }) => <>{l('M42 36C36 31 34 24 35 14M36 26l-9-4M35 19l5.5-6', '#d3b083', 4)}{e(24, 48, 13, 6.5, body.c, 22)}{e(24, 48, 8, 3.2, body.l, 22)}</> },
    face: ({ body }) => <>{e(60, 69, 14, 9, body.l)}{nose(64, 4.2)}{many([[52, 36], [60, 34], [68, 36], [56, 41], [64, 41]], o(0, 0, 1.9, body.l))}</>,
    tail: ({ body }) => <>{e(82, 94, 7.5, 5, body.d, -30)}{e(83.5, 95, 5, 3, body.l, -30)}</>,
  }),
  piece('lamb', 'Miel', 'Lamb', { box: [9.5, 3, 101],
    dyes: own('cream'), cheeks: ROSY,
    ruff: ({ body }) => <>{both(<>{o(53, 27, 9, body.c)}{o(40, 32, 9.5, body.c)}{o(31.5, 43, 9.5, body.c)}{o(29.5, 57, 9, body.c)}{o(35, 70, 8.5, body.c)}</>)}</>,
    ear: { at: [34, 52], art: ({ body }) => <>{e(22.5, 56, 11, 5.5, body.d, -24)}{e(22, 56.5, 7, 2.9, '#ffc2c8', -24)}</> },
    head: ({ body }) => <>{b(32, 30, 56, 48, 24, body.c)}{e(60, 59, 22, 18.5, body.l)}{many([[46, 40, 0], [55.3, 37], [64.7, 37], [74, 40]], o(0, 0, 6, body.c))}</>,
    face: ({ body }) => <>{l('M57.5 62.5l2.5 2 2.5-2', body.d, 2.4)}</>,
    belly: ({ body }) => many([[43, 102], [51.5, 104], [60, 104.5], [68.5, 104], [77, 102], [40, 94], [80, 94]], o(0, 0, 4.5, body.c)),
    tail: ({ body }) => <>{o(84, 92, 6.5, body.c)}{o(88, 88, 4, body.c)}</>,
  }),
  piece('monkey', 'Maimuță', 'Monkey', {
    dyes: own('brown', 'orange'), cheeks: ROSY, belly,
    ear: { at: [34, 55], art: ({ body }) => <>{o(26.5, 55, 11.5, body.c)}{o(26.5, 55, 6.7, body.l)}</> },
    face: ({ body }) => <>{both(o(50, 55, 11.5, body.l))}{b(38, 57, 44, 19, 9.5, body.l)}{both(o(58, 63.5, 1, body.d))}</>,
    tail: ({ body }) => l('M78 99c12 5 22-2 22-14 0-9-9-12-13-6-3 5 3 9 6 5', body.c, 5),
  }),
  piece('koala', 'Koala', 'Koala', { box: [8.5, 2, 103],
    dyes: own('grey', 'blue'), cheeks: ROSY, belly,
    ear: { at: [38, 42], art: ({ body }) => <>{o(28, 40, 15.5, body.c)}{many([[13.5, 45], [13, 38.5], [15.5, 32], [20, 27], [26, 24.5], [32.5, 25], [16, 51]], o(0, 0, 3.7, body.c))}{o(27, 42, 9.5, body.l)}</> },
    face: ({ body }) => <>{e(60, 70, 12, 7, body.l)}{b(54.7, 49.5, 10.6, 14.5, 5.3, NOSE)}{e(58.3, 53.5, 1.3, 2, '#8a6a74')}</>,
  }),
  piece('panda', 'Panda', 'Panda', {
    dyes: own('night'), cheeks: '#ff8fa8',
    ear: { at: [41, 38], art: ({ body }) => o(38, 33, 10, body.c) },
    head: () => b(32, 30, 56, 48, 24, '#faf3e6'),
    face: ({ body }) => <>{both(e(47.5, 58, 8.5, 9.5, body.c, 24))}{nose(65.5, 3.4)}</>,
    belly: () => e(60, 96, 15, 11, '#faf3e6'),
  }),
  piece('elephant', 'Elefant', 'Elephant', { bare: true, box: [5, -1, 110],
    dyes: own('blue', 'grey'), cheeks: ROSY, belly,
    ear: { at: [38, 48], art: ({ body }) => <>{p('M42 34C26 20 5 30 6 52c.5 16 15 26 32 19Z', body.d)}{p('M38 41c-10-8-23-3-23 11 0 10 9 16 20 13Z', '#ffb9cf')}</> },
    face: ({ body }) => <>{l('M59 52c1 9 1 18-6 21.5-5 2.5-10 0-10-4.5', body.d, 12.5)}{l('M59 51c1 9 1 18-6 21.5-4.5 2.2-8.8.5-9.8-2.5', body.c, 10)}{l('M55.5 57.5q3.5 1.3 7-.3M55.8 63q3.5 2 7 .8', body.d, 1.8)}</>,
    mouth: [68, 69],
    tail: ({ body }) => <>{l('M79 98q10 1 13-9', body.d, 3.6)}{e(93, 86.5, 2.6, 4, body.d, 20)}</>,
  }),
  piece('axolotl', 'Axolotl', 'Axolotl', { bare: true, box: [12, 5, 96],
    dyes: own('pink', 'yellow'), cheeks: '#ff5c8a', belly,
    ear: { at: [34, 52], art: ({ body }) => <>{fringe('M40 42C32 38 26 31 23 21', body.d)}{fringe('M36 54q-13-1-23-8', body.d)}{fringe('M37 65q-10 2-18 10', body.d)}{l('M40 42C32 38 26 31 23 21M36 54q-13-1-23-8M37 65q-10 2-18 10', body.l, 2.6)}</> },
    face: ({ body }) => <>{both(o(57, 63, 1, body.d))}{both(<>{o(39.5, 40, 1.8, body.d)}{o(44.5, 36.5, 1.3, body.d)}</>)}</>,
    tail: ({ body }) => <>{p('M74 100c14 6 24 0 27-12 2-8 0-14-3-19-3 8-8 12-15 16Z', body.d)}{p('M76 101c12 3 19-2 21-11 1-5 .5-9-1-13-3 7-8 9-14 13Z', body.c)}</>,
  }),
  piece('unicorn', 'Unicorn', 'Unicorn', {
    dyes: own('cream', 'pink'), cheeks: '#ff8fb8', belly,
    ear: { at: [42, 36], art: ({ body }) => <>{p('M38 42 33 21q0-3.5 3.5-2.5C44 21 50 26 52 33Z', body.c)}{p('M40.5 37l-3-12c4 2 7.5 5 9.5 9Z', '#ffb9cf')}</> },
    face: ({ body }) => <>{e(60, 70.5, 15, 8.5, body.l)}{both(o(54.5, 66.5, 1.2, body.d))}</>,
    horn: () => <>{p('M53.5 38 59 9q1-3 2 0l5.5 29q-6.5 3.5-13 0Z', '#ffcf4a')}{l('M55.3 32.5l9.5-4M56.6 25l7-3M58 17.5l4-1.7', '#e39a1a', 2.2)}</>,
    mane: {
      back: ({ hair }) => <>{p('M60 24C40 22 26 34 27 54c.5 10-5 16-9 20 9 2 16-1 20-7V40Z', hair.d)}{both(o(48, 27.5, 7, hair.c))}</>,
      front: ({ hair }) => p('M60 29c-9-3-21 0-25 13-1 6 1 9 5 9 1-8 6-12 12-12 5 0 8 4 8 4s3-4 8-4c4 0 8 1 11 5 0-10-9-18-19-15Z', hair.c),
    },
    tail: ({ hair }) => <>{p('M74 100c16 8 30 2 30-14 0-7-4-12-9-13 1 8-3 14-9 15-5 1-9 4-12 12Z', hair.d)}{p('M76 100c12 5 22 0 22-12 0-5-1-8-3-10 0 8-4 12-10 13-4 1-7 4-9 9Z', hair.c)}</>,
  }),
  piece('dragon', 'Dragon', 'Dragon', {
    dyes: own('green', 'red'), cheeks: '#ff8fb0',
    ear: { at: [36, 48], art: ({ body }) => <>{p('M42 40 18 31q-3-.5-2 2l5 7.5-5 6.5 7 4-2 7.5q0 3 3 1.5L40 60Z', body.d)}{p('M38 36 32.5 16q-.3-3.5 3-2L50 30Z', HORN)}{l('M35.5 24l4.5-3', HORN_D, 2.2)}</> },
    face: ({ body }) => <>{e(60, 68, 17, 10, body.l)}{both(o(55.5, 62.5, 1.3, body.d))}{many([[60, 33.5], [60, 39.5, 0, 0.75]], p('M-4 2 0-4 4 2Q0 4-4 2Z', body.d))}</>,
    tail: ({ body }) => <>{l('M74 100q22 6 26-14', body.d, 8)}{p('M100 67l9.5 15q1 3-2 2.5l-7.5-1.5-7.5 2.5q-3 .5-2-2.5Z', '#ffcf4a')}</>,
    belly: ({ body }) => <>{e(60, 96, 13, 10, body.l)}{l('M50.5 93.5h19M50 99h20', body.c, 1.8)}</>,
  }),
  piece('dino', 'Dinozaur', 'Dinosaur', { box: [12, 4, 96],
    dyes: own('teal', 'purple'), cheeks: '#ff8f7d',
    ruff: ({ body }) => <>{many([[60, 12.5], [44, 14], [76, 14], [30.5, 22], [89.5, 22], [21, 35], [99, 35], [18.5, 50], [101.5, 50]], o(0, 0, 5.5, body.l))}{p('M60 12C36 12 19 28 19 52c0 13 9 22 20 22h42c11 0 20-9 20-22 0-24-17-40-41-40Z', body.d)}{both(<>{o(46, 22, 3.2, body.c)}{o(31.5, 33, 3.2, body.c)}{o(26, 49, 3.2, body.c)}</>)}</>,
    face: ({ body }) => <>{e(60, 70, 15, 8.5, body.l)}{p('M55.5 64 59 54.5q1-2 2 0l3.5 9.5q-4.5 2.5-9 0Z', HORN)}{both(p('M40.5 45 38.5 32q0-3 2.5-1.5l8 11q-4 4.5-8.5 3.5Z', HORN))}</>,
    tail: ({ body }) => <>{p('M70 104c18 2 34-3 40-20 1-3-2-4-4-2-6 8-14 9-26 8Z', body.c)}{many([[89, 91, 12], [97.5, 88, 24], [104.5, 82.5, 36]], p('M-4 1 0-6 4 1Z', body.l))}</>,
    belly: ({ body }) => <>{e(60, 96, 13, 10, body.l)}{l('M50.5 93.5h19M50 99h20', body.c, 1.8)}</>,
  }),
  piece('robot', 'Robot', 'Robot', {
    dyes: own('blue', 'grey'), cheeks: '#ff8f9c',
    ear: { at: [30, 56], art: ({ body }) => <>{l('M27 50V33', body.d, 3)}{o(27, 30, 4.5, '#ffcf4a')}{b(22.5, 47, 12, 19, 4, body.d)}{b(20, 51.5, 5, 10, 2.5, body.l)}</> },
    head: ({ body }) => b(32, 30, 56, 48, 17, body.c),
    face: ({ body }) => <>{b(38, 44.5, 44, 28.5, 11, body.l)}{both(<>{o(38.5, 38.5, 1.5, body.d)}</>)}{b(52, 35.5, 16, 4.6, 2.3, body.d)}{many([[55.5, 37.8], [60, 37.8], [64.5, 37.8]], o(0, 0, 1.1, '#ffe28a'))}</>,
    belly: ({ body }) => <>{b(48, 86, 24, 13, 4, body.l)}{o(54, 92.5, 2.5, '#ff6b5e')}{o(60.5, 92.5, 2.5, '#ffcf4a')}{o(67, 92.5, 2.5, '#5fc26a')}</>,
  }),
  piece('monster', 'Monstruleț pufos', 'Fluffy monster', {
    dyes: own('purple', 'teal'), cheeks: '#ff7dab',
    ruff: ({ body }) => p('M56 25q3-5 8-6-1 4 1 6 4-4 10-3-2 3-1 5.5 5-2 10 1-3.5 1.5-4 4.5 5.5.5 8.5 5-4 0-5.5 3 4.5 2.5 5.5 8-3.5-1.5-5.5.5 3 4 2 9-2.5-3-5-2.5 1.5 5-1.5 9-1.5-3-4-3.5-1 6-5 9-1-4-3-5l-7 5H52l-7-5q-2 1-3 5-4-3-5-9-2.5.5-4 3.5-3-4-1.5-9-2.5-.5-5 2.5-1-5 2-9-2-2-5.5-.5 1-5.5 5.5-8-1.5-3-5.5-3 3-4.5 8.5-5-.5-3-4-4.5 5-3 10-1 1-2.5-1-5.5 6-1 10 3 1-2 1-4.5Z', body.c),
    ear: { at: [40, 34], art: () => <>{p('M36 42C27 35 24 26 26.5 15.5q1-2.5 3-1c3 6.5 9 11 18 15Z', HORN)}{l('M27.5 24.5l5.5-2.5M31.5 32l5.5-3.5', HORN_D, 2.4)}</> },
    face: ({ body }) => <>{p('M60 46c4-3 9-4 13-3 7 1.5 10 7 10 13 0 12-10 20-23 20S37 68 37 56c0-6 3-11.5 10-13 4-1 9 0 13 3Z', body.l)}{e(60, 63, 3.2, 2.3, body.d)}</>,
    belly: ({ body }) => <>{p('M41 86q-6 3-7 9 3-1 4.5 0-1 5 0 8.5 2.5-1.5 4.5-1 1 3 4 5 1.5-3 4-3.5 2.5 1.5 4.5 4 2-2.5 4.5-2.5t4.5 2.5q2-2.5 4.5-4 2.5.5 4 3.5 3-2 4-5 2-.5 4.5 1 1-3.5 0-8.5 1.5-1 4.5 0-1-6-7-9Z', body.c)}{e(60, 95, 12, 8.5, body.l)}</>,
  }),
];
