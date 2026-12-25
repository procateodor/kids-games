import { b, both, e, l, o, p, piece, type Art, type Item } from './draw';

/*
 * Heads of hair, for a child and for any creature that would like one. `back` hangs behind the head and the body,
 * `front` lies on the forehead and beside the cheeks, `top` stands above the head and goes under a hat.
 */
export interface HairArt { back?: Art; front?: Art; top?: Art }

export const HAIR: readonly Item<HairArt>[] = [
  piece('short', 'Păr scurt', 'Short hair', { tinted: true,
    top: ({ hair }) => p('M32 48C27 30 40 21 57 22c16-3 34 6 31 26q-3-5-4-12-12 0-22-6-10 7-25 7-4 5-5 11Z', hair.c),
    front: ({ hair }) => p('M33 46q3-6 5-10 13-1 22-7 9 6 23 7 2 4 4 10 1-8-3-14H37q-4 6-4 14Z', hair.c),
  }),
  piece('bob', 'Bob', 'Bob', { tinted: true,
    back: ({ hair }) => b(25, 24, 70, 58, 27, hair.d),
    front: ({ hair }) => <>{both(p('M60 26C40 24 27 36 28 58v14q0 5 4 5t4-5V56c0-8 3-13 10-16Z', hair.c))}{p('M36 46q8-1 14-7 12 6 34 7-4-19-24-19-20 0-24 19Z', hair.c)}</>,
  }),
  piece('curls', 'Bucle', 'Curls', { tinted: true,
    back: ({ hair }) => <>{o(60, 38, 27, hair.d)}{both(<>{o(34, 42, 13, hair.d)}{o(29, 58, 10, hair.d)}</>)}</>,
    top: ({ hair }) => <>{o(60, 25, 11, hair.c)}{both(<>{o(46, 27, 10, hair.c)}{o(36, 36, 9, hair.c)}</>)}</>,
    front: ({ hair }) => <>{o(60, 33, 7, hair.c)}{both(<>{o(48, 34, 7, hair.c)}{o(38, 41, 7, hair.c)}{o(33, 51, 5.500, hair.c)}</>)}{both(l('M44 30q3-3 6 0', hair.l, 2))}{e(60, 27, 4, 2, hair.l)}</>,
  }),
];
