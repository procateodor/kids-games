import { BLUE, BLUE_D, BLUE_L, BROWN_D, CREAM, GOLD, GOLD_D, GOLD_L, GREEN, GREEN_D, GREEN_L, INK, ORANGE, ORANGE_D, PAPER, PURPLE, PURPLE_D, RED, RED_D, W, at, b, e, face, flag, l, o, p, star } from '@/album/art/draw';
import type { Emblem } from './emblem';

const FLAME = 'M34 3c13 8 21 20 21 33 0 14-10 23-23 23S9 50 9 37c0-9 4.500-15 9.500-19.500 1.500 5 4 8 7 9C24.500 17 27 9 34 3Z';
const BOLT = 'M38 3 11 34.500q-1.500 2 1 2h15L21 60 53 26.500q1.500-2-1-2H37L42 5q.500-4-4-2Z';
const CHEVRON = 'M11 24 32 5l21 19v7L32 13 11 31Z';
const BITTEN = 'M32 18C38 13 45 13 49.500 16.500 45 19 44.500 24 47.500 26.500 43.500 29.500 44 35.500 48.500 37 46 40.500 48 45.500 52 46 48.500 54.500 43 59 38.500 59 35.500 59 34.500 57.500 32 57.500S28.500 59 25.500 59C17.500 59 8 48.500 8 34.500 8 15 24.500 11 32 18Z';

/** One for each kind of achievement: what is done in it, by things of the glade. */
export const FEATS = {
  // a snake grown so long that it lies in coils
  length: { hue: GREEN, art: <>
    {l('M16 51.500h34M19.500 40h26M23.500 29h18', GREEN_D, 12.500)}{l('M16 49.500h34M19.500 38h26M23.500 27h18', GREEN, 11)}
    {l('M50 49.500q7-1 7-8', GREEN, 6)}{o(24, 49.500, 2, GREEN_L)}{o(33, 49.500, 2, GREEN_L)}{o(42, 49.500, 2, GREEN_L)}{o(28, 38, 2, GREEN_L)}{o(37, 38, 2, GREEN_L)}
    {l('M32 21v6m0 0-2.500 3M32 27l2.500 3', RED, 2.200)}
    {e(32, 14, 14, 11, GREEN)}{p('M18 14a14 11 0 0 0 28 0Q40 21 32 21T18 14Z', GREEN_D)}{e(32, 19, 7, 3.500, GREEN_L)}{o(25.500, 10, 4.500, W)}{o(38.500, 10, 4.500, W)}{o(26, 10, 2.300, INK)}{o(38, 10, 2.300, INK)}
  </> },
  // up the hill to the flag
  levels: { hue: GREEN, art: <>
    {at(3, 2, <>
      {flag(32, 27, 24, RED, RED_D)}
      {p('M5 50Q16 22 32 23t27 27q-9 11-27 11T5 50Z', GREEN_D)}{p('M5 46Q16 18 32 19.500T59 46q-9 11-27 11T5 46Z', GREEN)}
      {l('M25 55q15-4 10-11t-7-10 4-11', CREAM, 5.500)}{o(15, 43, 3, W)}{o(15, 43, 1.300, GOLD)}{o(49, 38, 3, W)}{o(49, 38, 1.300, GOLD)}
    </>, 0.910)}
  </> },
  // three stars
  perfect: { hue: GOLD_D, art: <>{[[19.5, 41, -10], [44.5, 41, 10], [32, 19, 0]].map(([x, y, turn]) => <g key={x}>{star(x!, y! + 2.300, 1.360, '#d98200', turn)}{star(x!, y!, 1.360, GOLD, turn)}{face(x!, y!, 3.500, 1.500, 2.200)}</g>)}</> },
  streak: { hue: ORANGE, art: <>
    {p(FLAME, ORANGE)}{p('M34 3c13 8 21 20 21 33 0 14-10 23-23 23 14-7 18-32 2-56Z', ORANGE_D)}{p('M33 25c7 6 11 12 11 19 0 7.500-5 12-12 12s-12-5-12-11.500c0-7 6.500-9 13-19.500Z', GOLD)}{face(32, 43, 5, 2, 3)}
  </> },
  xp: { hue: GOLD_D, art: <>
    <path d={BOLT} fill="#d98200" transform="translate(0 2.500)" />{p(BOLT, GOLD)}{p('M37.500 6 15 32h12.500Z', GOLD_L)}
  </> },
  food: { hue: RED, art: <>
    {l('M32 17q0-6 4-10', BROWN_D, 4)}{at(35, 12, p('M0 0C1-7 8-10 15-9 14-2 8 2 0 0Z', GREEN))}
    {p(BITTEN, RED)}{p('M52 46C48.500 54.500 43 59 38.500 59 35.500 59 34.500 57.500 32 57.500c8-1 13.500-6 15.500-14.500q1.500 3 4.500 3Z', RED_D)}
    <path d="M49.500 16.500C45 19 44.500 24 47.500 26.500 43.500 29.500 44 35.500 48.500 37 46 40.500 48 45.500 52 46" fill="none" stroke={CREAM} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    {e(18, 28, 3.500, 6, W, 25)}
  </> },
  // a wizard's hat
  powerUps: { hue: PURPLE, art: <>
    {p('M15 48Q24 32 27 9q1-6 6-3 6 3.500 11 10-4-1-6 1 4 16 12 31Z', PURPLE)}{p('M27 9q1-6 6-3 6 3.500 11 10-4-1-6 1 4 16 12 31H36Q38 24 27 9Z', PURPLE_D)}
    {e(32, 50, 27, 8, PURPLE_D)}{e(32, 48, 27, 7.500, PURPLE)}{p('M16.500 46q3-4 4.500-8 11 4.500 24-.5l3 8q-15 6-31.500.5Z', GOLD)}
    {star(28, 28, 0.620, GOLD)}{star(50, 9, 0.500, GOLD, 12)}{star(11, 24, 0.480, GOLD, -12)}
  </> },
  games: { hue: BLUE, art: <>
    {p('M19 18h26c8 0 12 6 13.500 15 2 12 1 20-5 20-5.500 0-8-8-12-8h-19c-4 0-6.500 8-12 8-6 0-7-8-5-20C7 24 11 18 19 18Z', BLUE_D)}
    {p('M19 14.500h26c8 0 12 6 13.500 15 2 12 1 20-5 20-5.500 0-8-8-12-8h-19c-4 0-6.500 8-12 8-6 0-7-8-5-20C7 20.500 11 14.500 19 14.500Z', BLUE)}
    {l('M14 28.500h11M19.500 23v11', W, 4.500)}{o(43, 22.500, 3.200, GOLD)}{o(43, 34, 3.200, GREEN_L)}{o(37.200, 28.300, 3.200, '#ff9cc2')}{o(48.800, 28.300, 3.200, RED)}
  </> },
  // a road without an end
  endless: { hue: ORANGE, art: <>
    {l('M32 34C26 25 21 22 16 22a11 11 0 0 0 0 24c5 0 10-3 16-12s11-12 16-12a11 11 0 0 1 0 24c-5 0-10-3-16-12Z', ORANGE_D, 12)}
    {l('M32 31.500C26 22.500 21 19.500 16 19.500a11 11 0 0 0 0 24c5 0 10-3 16-12s11-12 16-12a11 11 0 0 1 0 24c-5 0-10-3-16-12Z', ORANGE, 11)}
    <path d="M32 31.500C26 22.500 21 19.500 16 19.500a11 11 0 0 0 0 24c5 0 10-3 16-12s11-12 16-12a11 11 0 0 1 0 24c-5 0-10-3-16-12Z" fill="none" stroke={W} strokeWidth="2.200" strokeLinecap="round" strokeDasharray="5 5.200" />
  </> },
  // one on another, higher and higher
  combo: { hue: RED, art: <>
    {([[24.500, PURPLE_D], [22, PURPLE], [13.500, RED_D], [11, RED], [2.500, GOLD_D], [0, GOLD]] as const).map(([y, c]) => <path key={c} d={CHEVRON} fill={c} stroke={c} strokeWidth="4" strokeLinejoin="round" transform={`translate(0 ${y})`} />)}
  </> },
  // a sticker, its corner coming off
  stickers: { hue: BLUE, art: <>
    {b(7, 10, 50, 50, 13, '#c3d0dc')}{p('M20 6h24q13 0 13 13v18L38 56H20Q7 56 7 43V19Q7 6 20 6Z', W)}
    {p('M20.500 10.500h23q9 0 9 9V35L36 51.500H20.500q-9 0-9-9v-23q0-9 9-9Z', BLUE)}
    {star(30, 29, 1.500, GOLD)}{face(30, 28, 4, 1.700, 2.300)}
    {p('M57 37 38 56Q36 44 41 40t16-3Z', PAPER)}{p('M57 37 38 56q3-9 7-12.500T57 37Z', BLUE_L)}
  </> },
} satisfies Record<string, Emblem>;
