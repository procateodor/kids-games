import { INK, both, e, l, o, p, piece, type Art, type Item } from './draw';

/* Small companions, drawn about 0, 0: on the `ground` beside the feet (0 is where they stand), or in the `air`. */
export interface PalArt { art: Art; place?: 'air' }

export const PALS: readonly Item<PalArt>[] = [
  piece('chick', 'Puișor', 'Chick', { art: () => <>{l('M-3-2v3M3-2v3', '#e07800', 2)}{p('M-9-11c0-7 4-11 9-11s9 4 9 11q0 9-9 9t-9-9Z', '#ffd23f')}{e(-5.500, -7, 3.500, 4, '#f7b500', -20)}{o(1, -14, 1.400, INK)}{o(6.500, -14, 1.400, INK)}{p('M2.500-12h4l-2 2.600Z', '#ff8a1f')}</> }),
  piece('butterfly', 'Fluture', 'Butterfly', { place: 'air', art: () => <>{both(<>{e(-5.500, -3, 5.500, 6.500, '#a97be3', -24)}{e(-4.500, 5, 4, 4.500, '#ff80ba', 20)}{o(-6, -3.500, 1.900, '#eaddfc')}</>, 0)}{l('M0-3V6', INK, 2.400)}{both(l('M0-4q-1-4-4-5', INK, 1.200), 0)}</> }),
  piece('mole', 'Cârtiță', 'Mole', { need: { game: 'cartitele', stars: 6 }, art: () => <>{p('M-9-3v-8q0-10 9-10t9 10v8Z', '#7d6b8f')}{e(0, -8, 4.600, 3.600, '#f2b8c6')}{o(0, -10, 2, '#ff7a94')}{o(-4.200, -13, 1.200, INK)}{o(4.200, -13, 1.200, INK)}{p('M-14 1q3-8 8-6 2-3 6-3t6 3q5-2 8 6Z', '#a8743d')}</> }),
];
