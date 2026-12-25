import { INK, PAPER, PAPER_D, b, both, e, l, o, p, piece, type Art, type Item } from './draw';

/*
 * Hats sit on the one head there is: their rim meets it at 34 and 86 across, 42 down. `back` lies behind the head (the
 * far side of a brim). A hat covers the top of the hair; `ears` says what a creature's own ears do about it.
 */
export interface HatArt { art: Art; back?: Art; ears?: 'over' | 'tuck' }

export const HATS: readonly Item<HatArt>[] = [
  piece('cap', 'Șapcă', 'Cap', { tinted: true,
    art: ({ hat }) => <>{p('M34 44C32 26 44 17 60 17s28 9 26 27Z', hat.c)}{p('M34 44C32 26 44 17 60 17c-9 5-11 15-11 27Z', hat.d)}{o(60, 17, 2.600, hat.l)}{p('M32.500 41q27.500-9 55 0c4 2 4 8-1 7.500q-26.500-6-53 0c-5 .500-5-5.500-1-7.500Z', hat.d)}</>,
  }),
  piece('beanie', 'Căciulă', 'Beanie', { tinted: true, ears: 'over',
    art: ({ hat }) => <>{o(60, 12, 6.500, hat.l)}{p('M34 43C32 24 44 16 60 16s28 8 26 27Z', hat.c)}{b(31.500, 37, 57, 10.500, 5.250, hat.d)}{l('M41 40v4M49 40v4M57 40v4M65 40v4M73 40v4M80 40v4', hat.c, 2)}</>,
  }),
  piece('astronaut', 'Cască de astronaut', 'Astronaut helmet', { need: { game: 'racheta', stars: 6 },
    back: () => <>{o(60, 50, 38, PAPER_D)}{o(60, 49, 36.500, PAPER)}{o(60, 51, 31.500, '#2b4a78')}</>,
    art: () => <>
      <circle cx={60} cy={51} r={31.500} fill="#8fd6ff" opacity={0.220} />
      <path d="M60 11a38 38 0 1 0 0 76 38 38 0 0 0 0-76Zm0 8.500a31.500 31.500 0 1 1 0 63 31.500 31.500 0 0 1 0-63Z" fill={PAPER} />
      {l('M36 42q4-12 15-15M34.500 50v1.500', '#ffffff', 3)}
      {both(<>{b(18, 44, 8, 16, 4, '#ff6b5e')}{b(16, 47, 4, 10, 2, '#d43a3a')}</>)}
      {l('M27 72Q60 98 93 72', PAPER_D, 4)}
      {e(60, 87.500, 5, 2.600, '#ffd23f')}{o(60, 14.500, 1.800, INK)}
    </>,
  }),
];
