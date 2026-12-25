import { PAPER, b, both, e, l, o, p, piece, type Art, type Dress, type Item } from './draw';
import { TORSO } from './kinds';

/*
 * Clothes lie on the body (47 to 73 at the neck, 38 to 82 at the foot, 74 to 106 down) and move with it; the head is
 * drawn over them, so no collar ever reaches the mouth. `sleeve` covers the arm, `foot` the feet.
 */
export interface ClothesArt {
  art: Art;
  sleeve?: (d: Dress) => { c: string; cuff?: string; long?: boolean };
  foot?: (d: Dress) => string;
}
/** A garment cut like the body itself, a little wider. */
export const COAT = 'M46.500 73h27c6.500 7 9 15.500 9 24.500q0 7.500-7.500 7.500h-30q-7.500 0-7.500-7.500c0-9 2.500-17.500 9-24.500Z';
const SHIRT = 'M46.500 73h27c5.500 5.500 8.500 13 9.300 21H37.200c.800-8 3.800-15.500 9.300-21Z';

export const CLOTHES: readonly Item<ClothesArt>[] = [
  piece('shirt', 'Tricou', 'T-shirt', { tinted: true,
    art: ({ clothes }) => <>{p(TORSO, '#4a5f8f')}{p(SHIRT, clothes.c)}{l('M52 80q8 5 16 0', clothes.d, 2.400)}</>,
    sleeve: ({ clothes }) => ({ c: clothes.d }), foot: () => '#3a4a72',
  }),
  piece('overalls', 'Salopetă', 'Dungarees', { tinted: true,
    art: ({ clothes }) => <>{p(COAT, PAPER)}{l('M40.500 88q19.500 5 39 0M43.500 82q16.500 5 33 0', '#c9d6e2', 2)}{p('M37 98q1-4 6-4h5V86q0-2 2-2h20q2 0 2 2v8h5q5 0 6 4 .500 8.500-7.500 8.500h-31Q36.500 106.500 37 98Z', clothes.c)}{both(<>{l('M50.500 86l-4-11', clothes.c, 4)}{o(51, 87.500, 1.700, '#ffe28a')}</>)}{p('M54.500 90h11v4.500q0 2.500-2.500 2.500h-6q-2.500 0-2.500-2.500Z', clothes.d)}</>,
    sleeve: () => ({ c: '#d5dfe9' }), foot: () => '#7a5236',
  }),
  piece('car', 'Mașină de carton', 'Cardboard car', { need: { game: 'autostrada', stars: 6 },
    art: ({ clothes }) => <>{p(TORSO, '#4a5f8f')}{p(SHIRT, clothes.l)}{both(l('M46 88l1-14', '#a8743d', 3.500))}{b(30, 85, 60, 19, 5, '#e2b173')}{b(30, 97, 60, 7, 3.500, '#c28d4e')}{both(<>{o(38.500, 91.500, 3.800, '#fff3c2')}{e(41, 104, 6, 4.500, '#3d455b')}{e(41, 104, 2.600, 2, '#a6b3c0')}</>)}{b(52, 89, 16, 5.500, 2.700, '#a8743d')}{l('M56 100h8', '#ffffff', 2.400)}</>,
    sleeve: ({ clothes }) => ({ c: clothes.d }), foot: () => '#3a4a72',
  }),
];
