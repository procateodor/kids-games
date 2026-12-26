import { BLUE, BLUE_D, BLUE_L, BROWN, BROWN_D, GOLD, GOLD_D, GOLD_L, GREEN, GREEN_D, GREEN_L, GREY, GREY_D, INK, MUD, ORANGE, ORANGE_D, PAPER_D, PINK, PINK_D, PURPLE, PURPLE_D, RED, RED_D, TAN, W, apple, at, b, both, carrot, cheeks, drop, e, face, heart, l, leaf, o, p, wheel } from '@/album/art/draw';
import type { Emblem } from './emblem';

const LIME = '#79d634', LIME_D = '#4d9e12', FUR = '#f0d9b8', FUR_D = '#d9b88e';
const rabbit = (x: number, y: number, k: number) => at(x, y, <>
  {e(-6, -17, 4, 11, FUR_D, -10)}{e(6, -17, 4, 11, FUR_D, 10)}{e(-6, -17, 1.900, 7.500, PINK, -10)}{e(6, -17, 1.900, 7.500, PINK, 10)}
  {e(0, 0, 13, 11.500, FUR)}{e(0, 4.500, 6, 4.500, '#fff6e8')}{o(-5.500, -2, 2, INK)}{o(5.500, -2, 2, INK)}{e(0, 1.500, 2, 1.400, PINK_D)}{o(-9, 3, 2, '#ffb3b3')}{o(9, 3, 2, '#ffb3b3')}
</>, k);

/** A ball `r` round, darker on its far side. */
const orb = (x: number, y: number, r: number, c: string, d: string) => <>{o(x, y, r, c)}<path d="M.5-.866A1 1 0 1 1-.866.5 1.350 1.350 0 0 0 .5-.866Z" fill={d} transform={`translate(${x} ${y}) scale(${r})`} />{e(x - r * 0.4, y - r * 0.4, r * 0.18, r * 0.27, W, 35)}</>;

/** One for each game, by its id: its own hero or thing. */
export const GAMES_ART = {
  sarpele: { hue: GREEN, art: <>
    {l('M12 52q-7-14 9-15 13 0 17 7 5 8 14 4', GREEN_D, 11)}{l('M12 50q-7-14 9-15 13 0 17 7 5 8 14 4', GREEN, 9.500)}
    {apple(46, 22, 1.050)}
    {l('M22 27v7m0 0-2.500 3M22 34l2.500 3', RED, 2.200)}{e(22, 18, 15.500, 12.500, GREEN)}{p('M6.500 18a15.500 12.500 0 0 0 31 0Q31 26 22 26T6.500 18Z', GREEN_D)}{e(22, 23.500, 8, 4, GREEN_L)}{o(15, 13, 5, W)}{o(29, 13, 5, W)}{o(15.500, 13, 2.500, INK)}{o(28.500, 13, 2.500, INK)}
  </> },
  autostrada: { hue: LIME, art: <>
    {rabbit(32, 26, 0.900)}
    {b(9, 46, 11, 13, 3.500, INK)}{b(44, 46, 11, 13, 3.500, INK)}
    {p('M14 30q2-3 5-3h26q3 0 5 3l4 8q3 1.500 3 5v6q0 5-5 5H12q-5 0-5-5v-6q0-3.500 3-5Z', LIME)}{p('M7 46h50v3q0 5-5 5H12q-5 0-5-5Z', LIME_D)}
    {b(17, 42, 30, 6, 3, '#2f6a08')}{o(14, 42, 4.200, GOLD_L)}{o(50, 42, 4.200, GOLD_L)}
  </> },
  racheta: { hue: RED, art: at(32, 31, <>
    {p('M-7 18Q-9 26 0 33 9 26 7 18Z', ORANGE)}{p('M-4 18q-1 5 4 9 5-4 4-9Z', GOLD)}
    {p('M-9 6q-10 4-10 15l10-4ZM9 6q10 4 10 15l-10-4Z', RED_D)}
    {p('M0-31Q13-19 13-1q0 11-4 20H-9q-4-9-4-20Q-13-19 0-31Z', W)}{p('M0-31Q13-19 13-1q0 11-4 20H1Q9-6 0-31Z', PAPER_D)}{p('M0-31q8 7 11 17h-22Q-8-24 0-31Z', RED)}{o(0, -3, 7, RED_D)}{o(0, -3, 5, BLUE_L)}{b(-9, 14, 18, 5, 2, RED)}
  </>, 1, 32) },
  dealuri: { hue: ORANGE, art: <>
    {at(3, 3, <>
      {p('M3 46Q24 48 60 24 64 48 48 57 30 66 14 57 6 52 3 46Z', GREEN_D)}{p('M3 43Q24 45 60 21 63 44 47 53 30 61 14 53 6 49 3 43Z', GREEN)}
      {at(29, 25, <>{p('M-22 3q0-6 7-7l4-9q1.500-3 5-3H4q3.500 0 5 3l4 8 6 1.500q4 1 4 6v4q0 2.500-2.500 2.500h-40q-2.500 0-2.500-2.500Z', ORANGE)}{p('M-22 3h45v3.500q0 2.500-2.500 2.500h-40q-2.500 0-2.500-2.500Z', ORANGE_D)}{p('M-7-5l3-7h4.500v7ZM5-5v-7l1 .2L9-5Z', BLUE_L)}{wheel(-11, 9, 8)}{wheel(12, 9, 8)}</>, 0.950, -17)}
    </>, 0.910)}
  </> },
  norisor: { hue: BLUE, art: <>
    {p('M15 53A12 12 0 0 1 11 30a13 13 0 0 1 14-11 15 15 0 0 1 24 9 13 13 0 0 1 1 25Z', '#3b93dd')}{p('M15 50A12 12 0 0 1 11 27a13 13 0 0 1 14-11 15 15 0 0 1 24 9 13 13 0 0 1 1 25Z', '#6fc6fb')}
    {at(35, 15, <>{p('M-13 0q0-13 13-13T13 0Z', ORANGE)}{o(0, -13.500, 3, GOLD)}{b(-15, -2.500, 30, 6, 3, ORANGE_D)}</>, 0.900, 8)}{face(31, 32, 7, 2.700, 4)}{cheeks(31, 38, 13, PINK)}
  </> },
  goana: { hue: ORANGE, art: <>
    {at(49, 22, carrot(0, 0, 1.250), 1, 28)}{rabbit(25, 39, 1.500)}{p('M7 28q18-9 36 0v5q-18-8-36 0Z', RED)}
  </> },
  zidul: { hue: RED, art: <>
    {[[5, 10, RED, RED_D], [24, 10, GOLD, GOLD_D], [43, 10, BLUE, BLUE_D], [5, 24, GREEN, GREEN_D], [43, 24, PURPLE, PURPLE_D]].map(([x, y, c, d]) => <g key={`${x}${y}`}>{b(x as number, (y as number) + 2.500, 16.500, 10.500, 3, d as string)}{b(x as number, y as number, 16.500, 10.500, 3, c as string)}</g>)}
    {l('M20 48l6-9', PAPER_D, 4)}{orb(32, 31, 7, '#3a4a58', INK)}{b(14, 51, 34, 8, 4, BROWN_D)}{b(14, 49, 34, 7.500, 3.700, BROWN)}
  </> },
  cartitele: { hue: BROWN, art: <>
    {e(32, 51, 27, 9, '#5d3c22')}{p('M13 50V29Q13 7 32 7t19 22v21q-19 8-38 0Z', MUD)}{p('M51 29v21q-8 4-16 4Q48 40 41 9q10 5 10 20Z', '#64462f')}{e(32, 34, 11.500, 9, TAN)}{o(24, 23, 2.700, INK)}{o(40, 23, 2.700, INK)}{e(32, 28.500, 5, 3.700, PINK_D)}{l('M28 37q4 3.500 8 0', INK, 2)}
    {p('M5 51q27 11 54 0-1 11-27 11T5 51Z', BROWN)}{both(<>{e(14, 50, 6, 4.500, PINK)}</>)}
  </> },
  bolidul: { hue: RED, art: at(32, 31, <>
    {/* seen from above, its two flames behind it */}
    {p('M-13 14q-3 9 3 17 7-7 5-17ZM13 14q3 9-3 17-7-7-5-17Z', ORANGE)}{p('M-11 14q-1 6 2 10 4-4 3-10ZM11 14q1 6-2 10-4-4-3-10Z', GOLD)}
    {b(-20, -14, 8, 12, 3, INK)}{b(12, -14, 8, 12, 3, INK)}{b(-21, 5, 9, 13, 3, INK)}{b(12, 5, 9, 13, 3, INK)}
    {b(-15, -27, 30, 6, 2.500, RED_D)}{p('M0-32Q9-24 10-8q5 5 5 14v9q0 3-3 3h-24q-3 0-3-3V6q0-9 5-14Q-9-24 0-32Z', RED)}{p('M0-32Q9-24 10-8q5 5 5 14v9q0 3-3 3H3Q9-6 0-32Z', RED_D)}
    {l('M0-25v7', W, 3.200)}{e(0, -1, 6, 9, INK)}{o(0, 1, 4.200, GOLD)}{b(-16, 14, 32, 5.500, 2.500, RED_D)}
  </>, 0.980, 28) },
  perechile: { hue: PINK_D, art: <>
    {at(22, 32, <>{b(-14, -18.500, 28, 40, 5, GREEN_D)}{b(-14, -21, 28, 40, 5, GREEN)}{[0, 90, 180, 270].map((a) => <circle key={a} cx="0" cy="-6" r="5" fill={GREEN_L} transform={`translate(0 -1) rotate(${a})`} />)}{o(0, -1, 3.600, GOLD)}</>, 1, -13)}
    {at(41, 34, <>{b(-14, -18.500, 28, 40, 5, GOLD_D)}{b(-14, -21, 28, 40, 5, GOLD)}{b(-10.500, -17.500, 21, 33, 3, W)}{heart(0, 0, 0.950, PINK_D)}{heart(0, -1.300, 0.950, PINK)}{face(0, -2.500, 3.200, 1.400, 1.800)}</>, 1, 10)}
  </> },
  peticele: { hue: ORANGE, art: <>
    {([[6, 7, GREEN, GREEN_D], [6, 41, BLUE, BLUE_D], [23, 41, BLUE, BLUE_D], [40, 24, ORANGE, ORANGE_D], [40, 41, ORANGE, ORANGE_D], [6, 24, GREEN, GREEN_D], [40, 7, GREEN, GREEN_D]] as const).map(([x, y, c, d]) => <g key={`${x}${y}`}>{b(x, y + 3, 16, 14.500, 4, d)}{b(x, y, 16, 14.500, 4, c)}</g>)}
    {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx="31" cy="15" r="6" fill={W} transform={`rotate(${a} 31 24)`} />)}{o(31, 24, 6, GOLD)}
  </> },
  cosurile: { hue: BROWN, art: <>
    {carrot(17, 21, 1, -24)}{drop(47, 20, 1.050)}{p('M32 34C22 27 20 15 25 11q7-3 14 0c5 4 3 16-7 23Z', RED)}{leaf(31, 10, -10, 0.700)}{leaf(33, 10, -110, 0.700, GREEN_D)}{o(28, 18, 1.100, GOLD_L)}{o(36, 18, 1.100, GOLD_L)}{o(32, 23, 1.100, GOLD_L)}
    {p('M9 33h46l-4 20q-1 6-7 6H20q-6 0-7-6Z', TAN)}{p('M55 33l-4 20q-1 6-7 6h-8q8-10 9-26Z', '#c98f55')}{l('M13 42.500h38M15 51h34', BROWN, 3)}{b(5, 28.500, 54, 8, 4, BROWN)}{b(5, 28.500, 54, 5, 2.500, '#c08550')}
  </> },
  culesul: { hue: RED, art: <>
    {/* the apple on its way into the basket */}
    {l('M14 17v-7M50 17v-7M8 26v-5M56 26v-5', '#8fcdf5', 3.200)}
    {apple(32, 21, 1.450)}
    {p('M4 39h56q-1 20-20 20H24Q5 59 4 39Z', TAN)}{p('M60 39q-1 20-20 20h-8q18-3 19-20Z', '#c98f55')}{l('M9 48q23 6 46 0', BROWN, 3)}{b(2, 34.500, 60, 8, 4, BROWN)}{b(2, 34.500, 60, 5, 2.500, '#c08550')}
  </> },
  livada: { hue: GREEN, art: <>
    {/* a tree full of apples */}
    {p('M27 38h10l1.500 15q.5 6 6 7h-25q5.500-1 6-7Z', BROWN)}{p('M37 38l1.500 15q.5 6 6 7H34q2-10 0-22Z', BROWN_D)}
    {o(17, 32, 13, GREEN_D)}{o(47, 32, 13, GREEN_D)}{o(32, 36, 12, GREEN_D)}{o(32, 17, 15, GREEN)}{o(17, 28, 13, GREEN)}{o(47, 28, 13, GREEN)}{o(32, 31, 12, GREEN)}
    {([[32, 13], [17, 26], [47, 26], [32, 33]] as const).map(([x, y]) => <g key={`${x}${y}`}>{o(x, y + 1.300, 5.300, RED_D)}{o(x, y, 5.300, RED)}{e(x - 1.700, y - 1.700, 1, 1.500, W, 30)}</g>)}
  </> },
  turnul: { hue: BROWN, art: <>
    {at(3.500, 3.500, <>
      {l('M31 20V4', BROWN_D, 3)}{p('M32.500 2.500 47 8 32.500 13.500Z', RED)}
      {b(17, 21, 30, 12, 4, GREEN_D)}{b(17, 18, 30, 12, 4, GREEN)}{b(9, 35, 38, 12, 4, ORANGE_D)}{b(9, 32, 38, 12, 4, ORANGE)}{b(5, 49, 54, 12, 4, BROWN_D)}{b(5, 46, 54, 12, 4, TAN)}
      {face(32, 23, 5, 1.900, 2.500)}
    </>, 0.890)}
  </> },
  bulele: { hue: BLUE, art: <>
    {([[19, 20, 14, RED, RED_D], [46, 21, 13, GOLD, GOLD_D], [33, 44, 15, BLUE, BLUE_D]] as const).map(([x, y, r, c, d]) => <g key={x}>{orb(x, y, r, c, d)}</g>)}
    {o(12, 45, 4.500, '#8fd0f7')}{o(12, 45, 2.500, BLUE_L)}{o(54, 41, 3.500, '#8fd0f7')}{o(54, 41, 1.800, BLUE_L)}{face(33, 45, 5, 2, 3)}
  </> },
  baia: { hue: GOLD_D, art: <>
    {/* the duck in its foam */}
    {o(52, 16, 5, '#8fd0f7')}{o(52, 16, 3.200, '#e4f5ff')}{o(56, 27, 2.800, '#8fd0f7')}
    {p('M12 34q8 4 15 3-9-5-9-16A15 15 0 0 1 48 21q0 6-4 11 14 3 14 16-8 11-26 11T8 48Q8 38 12 34Z', GOLD)}{p('M58 48q-8 11-26 11T8 48q24 7 40-8Q58 40 58 48Z', GOLD_D)}
    {p('M20 24q-8-3-14 0 2 7 14 7Z', ORANGE)}{o(28, 18, 2.700, INK)}{o(32, 25, 2.600, '#ff9f6b')}
    {([[10, 53, 7], [21, 56, 7], [32, 54, 7.500], [43, 56, 7], [54, 53, 7]] as const).map(([x, y, r]) => <g key={x}>{o(x, y + 1.500, r, '#8fd0f7')}{o(x, y, r, '#e4f5ff')}</g>)}
  </> },
  camara: { hue: PINK_D, art: <>
    {/* a jar of jam */}
    {p('M14 23q0-6 6-6h24q6 0 6 6v29q0 7-7 7H21q-7 0-7-7Z', PINK)}{p('M50 23v29q0 7-7 7h-8q9-14 7-42h2q6 0 6 6Z', PINK_D)}
    {b(18, 28, 28, 21, 4.500, '#fff3dc')}{face(32, 36, 5.500, 2.200, 3)}{cheeks(32, 41, 10, '#ffb3b3')}
    {p('M11 15h42l4 7q-3 4-7 1-4 4-9 0-4.500 4-9 0-4.500 4-9 0-5 4-9 0-4 3-7-1Z', RED_D)}{b(12, 4, 40, 13, 5, RED)}{o(22, 10.500, 2, W)}{o(32, 10.500, 2, W)}{o(42, 10.500, 2, W)}
  </> },
  istetii: { hue: PURPLE, art: <>
    {p('M12 34q0-18 20-18t20 18q0 25-20 25T12 34Z', PURPLE)}{p('M52 34q0 25-20 25 12-6 14-38 6 5 6 13Z', PURPLE_D)}{e(32, 48, 11, 9, '#ddc6fb')}
    {both(<>{o(22.500, 31, 9.500, GOLD)}{o(22.500, 31, 7.300, W)}{o(24, 31, 3.600, INK)}</>)}{p('M28.500 36h7L32 42Z', ORANGE)}
    {p('M17 16h30v6q-15 5-30 0Z', '#2c2735')}{p('M32 2 60 12 32 22 4 12Z', INK)}{l('M52 15v11', GOLD_D, 2.500)}{o(52, 28, 3, GOLD)}
  </> },
  paznicii: { hue: BLUE_D, art: <>
    {/* the grumpy cloud, and the little ship before it */}
    {p('M14 35A11 11 0 0 1 11 14 14 14 0 0 1 24 5a15 15 0 0 1 22 5 13 13 0 0 1 4 25Z', '#62707f')}{p('M14 32A11 11 0 0 1 11 11 14 14 0 0 1 24 2.500 15 15 0 0 1 46 8 13 13 0 0 1 50 32Z', '#8593a2')}
    {o(21, 18, 2.700, INK)}{o(43, 18, 2.700, INK)}{l('M16 11.500l8 3M48 11.500l-8 3', INK, 2.800)}
    {p('M27 54q0 7 5 10 5-3 5-10Z', ORANGE)}{p('M23 46q-9 2-9 11l10-3ZM41 46q9 2 9 11l-10-3Z', ORANGE_D)}
    {p('M32 23Q43 32 43 45q0 6-3 11H24q-3-5-3-11Q21 32 32 23Z', GOLD)}{p('M32 23Q43 32 43 45q0 6-3 11h-6Q39 40 32 23Z', GOLD_D)}{o(32, 41, 6, '#b87200')}{o(32, 41, 4, BLUE_L)}
  </> },
  turnirul: { hue: GREEN, art: <>
    {/* two noodles crossed, the frog behind them */}
    {l('M8 13 56 54', PURPLE_D, 10)}{l('M56 13 8 54', RED_D, 10)}{l('M8 11 56 52', PURPLE, 9)}{l('M56 11 8 52', RED, 9)}
    {both(<>{o(20, 19, 9, GREEN)}{o(20, 18, 6, W)}{o(21, 18, 3, INK)}</>)}{p('M9 36q0-16 23-16t23 16q0 17-23 17T9 36Z', GREEN)}{p('M55 36q0 17-23 17-19 0-22.500-11 40 8 41-15Q55 31 55 36Z', GREEN_D)}{l('M20 36q12 10 24 0', INK, 2.800)}{o(16, 36, 2.800, '#ff9f9f')}{o(48, 36, 2.800, '#ff9f9f')}
  </> },
  stropii: { hue: BLUE, art: <>
    {/* the drop that washes the mud away */}
    {p('M4 52q2-7 9-5 3-6 9-3 9-5 18 0 7-3 10 3 8-2 10 5 0 8-28 8T4 52Z', MUD)}{o(9, 38, 3, MUD)}{o(56, 37, 2.500, MUD)}
    {drop(32, 30, 1.850)}{e(22, 28, 2.700, 5, W, 22)}{o(26, 34, 2.600, INK)}{o(39, 34, 2.600, INK)}{l('M27.500 40q5 5 10 0', INK, 2.300)}{o(20.500, 40, 2.500, PINK)}{o(44, 40, 2.500, PINK)}
    {p('M8 55q8-4 16-1 8-3 16 0 8-3 16 1-6 5-24 5T8 55Z', '#95735c')}
  </> },
  eroii: { hue: ORANGE, art: <>
    {/* the fox in a hero's mask */}
    {p('M10 28 8 6q0-3 3-2l15 11ZM54 28l2-22q0-3-3-2L38 15Z', ORANGE_D)}{p('M14 20 13 11l8 6ZM50 20l1-9-8 6Z', '#5b3a26')}
    {p('M8 31Q8 12 32 12t24 19q0 9-8 16L36 57q-4 3-8 0L16 47Q8 40 8 31Z', ORANGE)}{p('M9 35q11 1 16 8l7 5 7-5q5-7 16-8-1.500 6.500-7 12L36 57q-4 3-8 0L16 47Q10.500 41.500 9 35Z', '#fff0dc')}
    {p('M6 25q12-5 26 0 14-5 26 0 1 14-13 14-9 0-13-8-4 8-13 8Q5 39 6 25Z', RED)}{e(21, 30, 5.500, 4.500, W)}{e(43, 30, 5.500, 4.500, W)}{o(22, 30, 2.700, INK)}{o(42, 30, 2.700, INK)}
    {e(32, 47, 4, 3, INK)}{l('M28 52q4 3 8 0', INK, 1.800)}
  </> },
  catesunt: { hue: BLUE, art: <>
    {/* three dots, and the apples to count */}
    {b(8, 5, 36, 42, 9, BLUE_D)}{b(8, 2, 36, 42, 9, '#62b9f8')}{o(17.500, 10.500, 4.600, W)}{o(26, 20.500, 4.600, W)}{o(34.500, 30.500, 4.600, W)}
    {apple(46, 47, 1.150)}{apple(23, 51, 0.850, GREEN, GREEN_D)}
  </> },
  bucatele: { hue: RED, art: <>
    {/* a house of shapes */}
    {b(12, 32, 32, 27, 4, BLUE_D)}{b(12, 29, 32, 27, 4, BLUE)}{p('M25 5q3-4 6 0l22 22q3 5-3 5H6q-6 0-3-5Z', RED_D)}{p('M25 3q3-4 6 0l22 21q3 5-3 5H6q-6 0-3-5Z', RED)}
    {b(23, 39, 11, 17, 3, BLUE_L)}{o(49, 47, 11, GOLD_D)}{o(49, 44.500, 11, GOLD)}{face(49, 43, 4, 1.700, 2.200)}
  </> },
  trosc: { hue: ORANGE_D, art: <>
    {/* the biscuit, in two */}
    {l('M32 13V4M20 16l-5-8M44 16l5-8', GOLD_D, 5)}
    {at(17, 39, <>{p('M-15 0q0-12 13-12H8l5 6-6 5 6 5-6 8H-2Q-15 12-15 0Z', '#a95c18')}{p('M-15-3.500q0-12 13-12H8l5 6-6 5 6 5-6 8H-2Q-15 8.500-15-3.500Z', '#eb9a3e')}{o(-7, -7, 1.800, '#fff0d4')}{o(0, 2, 1.800, '#fff0d4')}{o(1, -10, 1.800, '#fff0d4')}</>, 1, -24)}
    {at(47, 39, <>{p('M15 0q0-12-13-12h-14l5 6-6 5 6 5-6 8H2Q15 12 15 0Z', '#a95c18')}{p('M15-3.500q0-12-13-12h-14l5 6-6 5 6 5-6 8H2Q15 8.500 15-3.500Z', '#eb9a3e')}{o(7, -7, 1.800, '#fff0d4')}{o(0, 2, 1.800, '#fff0d4')}{o(-1, -10, 1.800, '#fff0d4')}</>, 1, 24)}
    {o(32, 51, 2.300, '#eb9a3e')}{o(25, 57, 1.800, '#eb9a3e')}{o(39, 57, 1.800, '#eb9a3e')}
  </> },
  cuvintel: { hue: GREEN_D, art: <>
    {/* pebbles with letters */}
    {e(32, 47, 26, 12, GREY_D)}{e(32, 44, 26, 12, GREY)}{e(32, 23, 21, 18, GOLD_D)}{e(32, 20, 21, 18, GOLD)}
    {l('M24 29 32 10l8 19M27.500 23h9', '#6b4a08', 5)}{o(17, 45, 2.200, INK)}{o(47, 45, 2.200, INK)}{l('M28 47q4 3.500 8 0', INK, 2)}
  </> },
} satisfies Record<string, Emblem>;
