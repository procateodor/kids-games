import type { Pt } from '@poiana/ui';
import { FURS, SKINS, type Dye } from './colours';
import { INK, b, both, e, l, o, p, piece, type Art, type Item } from './draw';

/*
 * Who it can be. All of them have the same head (a soft box, 32 to 88 across, 30 to 78 down), the same body, arms and
 * feet, so whatever is worn fits every one; what tells them apart stands round the head and behind the body, where a
 * shadow of 32 pixels still shows it.
 */

/** The head every kind has, and the body under it. */
export const HEAD: Art = ({ body }) => b(32, 30, 56, 48, 24, body.c);
export const TORSO = 'M47 74h26c6 7 8.500 15 8.500 23.500q0 6.500-7 6.500h-29q-7 0-7-6.500C38.500 89 41 81 47 74Z';

export interface KindArt {
  /** Its colours, the most natural first. */
  dyes: readonly Dye[];
  /** On the head, under the face: a mask, a muzzle, a nose. */
  face: Art;
  /** The left ear (the right one is its mirror), behind the head, and where it turns. */
  ear?: { at: Pt; art: Art };
  /** What grows out of the head's top, over hair and hats (a horn). */
  horn?: Art;
  /** Behind the body, on the right. */
  tail?: Art;
  /** On the body, under the clothes: a belly. */
  belly?: Art;
  cheeks: string;
}

const own = (first: string): readonly Dye[] => [...FURS].sort((x, y) => Number(y.id === first) - Number(x.id === first));

export const KINDS: readonly Item<KindArt>[] = [
  piece('child', 'Copil', 'Child', {
    dyes: SKINS, cheeks: '#ff7d6b',
    ear: { at: [33, 58], art: ({ body }) => <>{o(32.500, 58, 5.500, body.c)}{o(31.800, 58, 2.600, body.d)}</> },
    face: ({ body }) => l('M58.600 63.200q1.400 1.200 2.800 0', body.d, 2.200),
  }),
  piece('fox', 'Vulpe', 'Fox', {
    dyes: own('orange'), cheeks: '#ff7d6b',
    ear: { at: [42, 38], art: ({ body }) => <>{p('M35 48 32.500 17.500q0-3.500 3-2L56 33Z', body.c)}{p('M32.700 21l-.2-3.500q0-3.500 3-2l7.500 6.400q-5 3.500-10.300-.900Z', INK)}{p('M38.500 40l-.8-12 8.300 7.500Z', body.l)}</> },
    face: ({ body }) => <>
      {both(p('M60 72C50 78 33 74 32 57c5-1 8-7 14-8 8-1 11 6 14 13Z', body.l))}
      {e(60, 62.500, 3.600, 2.700, INK)}
    </>,
    tail: ({ body }) => <>{p('M70 104c14 3 32-2 33-20 .500-9-5-14-8-19-5 6-13 9-14 19-.500 7-4 11-11 13Z', body.c)}{p('M103 84c.500-9-5-14-8-19-3.500 4.500-8.500 7-11.500 11.500q5.500-1 8 3t11.500 4.500Z', body.l)}</>,
    belly: ({ body }) => e(60, 97, 13, 10, body.l),
  }),
  piece('dragon', 'Dragon', 'Dragon', {
    dyes: own('green'), cheeks: '#ff8fb0',
    ear: { at: [36, 48], art: ({ body }) => <>{p('M40 40 18 32q-3-.500-2 2l5 7-4 6 6 4-1 7q0 3 3 1.500L38 60Z', body.d)}{p('M38 34 33 17q-.300-3.500 3-2l13 14Z', body.l)}</> },
    face: ({ body }) => <>
      {e(60, 67, 17, 10, body.l)}
      {both(o(56, 61.500, 1.200, body.d))}
    </>,
    tail: ({ body }) => <>{l('M74 100q22 6 26-14', body.d, 8)}{p('M100 68l9 15q1 3-2 2.500l-7-1.500-7 2.500q-3 .500-2-2.500Z', body.l)}</>,
    belly: ({ body }) => <>{e(60, 97, 13, 10, body.l)}{l('M51 95h18M50 100h20', body.c, 1.600)}</>,
  }),
];
