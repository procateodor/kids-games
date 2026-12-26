import type { ReactNode } from 'react';
import { BLUE_L, BROWN, BROWN_D, GOLD, GOLD_L, GREEN, GREY, MUD, RED, RED_D, TAN, W, apple, at, b, carrot, drop, e, face, glad, l, o, p } from './draw';

/** What each game gathers, small, for the sign of „so many of these” (about 0, 0, some 24 across). */
export const THINGS: Readonly<Record<string, ReactNode>> = {
  sarpele: apple(0, 1), culesul: apple(0, 1), goana: apple(0, 1, 1, GREEN, '#3f9a37'), autostrada: carrot(0, 0, 0.8, 20),
  racheta: <>{o(0, 0, 11, GOLD_L)}{o(0, 0, 6.5, GOLD)}{e(-5, -6, 3, 5, BROWN_D, -40)}</>,
  dealuri: <>{l('M0-10v-3', BROWN_D, 3)}{p('M-8-2H8Q8 7 0 12-8 7-8-2Z', TAN)}{p('M-10-2q0-9 10-9t10 9q0 1.5-1.500 1.500h-17q-1.500 0-1.500-1.500Z', BROWN)}</>,
  norisor: drop(0, 0, 0.9),
  cosurile: <>{l('M-8-2q0-10 8-10t8 10', BROWN_D, 2.800)}{p('M-11-3h22l-2 12q-.4 3-3 3h-12q-2.600 0-3-3Z', TAN)}{l('M-9 3.500H9', BROWN, 2)}</>,
  cartitele: <>{o(0, 0, 11, MUD)}{e(0, 4, 6, 4.500, TAN)}{glad(0, -4, 4, 0.1)}{e(0, 1, 2.600, 1.900, '#ea6b9f')}</>,
  turnul: <>{b(-12, -11, 24, 10, 2.500, TAN)}{b(-12, 1, 24, 10, 2.500, BROWN)}</>,
  bulele: <>{o(0, 0, 11, '#8fd0f7')}{o(0, 0, 8.500, BLUE_L)}{e(-3.500, -3.500, 2, 3, W, 35)}</>,
  stropii: <>{p('M-12 6q0-5 4-5 0-10 8-10t8 10q4 0 4 5 0 5-12 5T-12 6Z', MUD)}{at(0, -2, face(0, 0, 3.500, 1.600, 2))}</>,
  trosc: <>{o(0, 0, 11, TAN)}{o(-4, -4, 2, BROWN_D)}{o(4.500, -2, 2, BROWN_D)}{o(-1, 5, 2, BROWN_D)}</>,
  cuvintel: <>{e(0, 0, 12, 10.500, GREY)}{l('M-4 5 0-6 4 5M-2.500 1.500h5', W, 2.400)}</>,
};
/** A wrapped gift, for „so many powers”. */
export const GIFT: ReactNode = <>{l('M0-6q-3-7-7-4 0 4 7 4Zq3-7 7-4 0 4-7 4Z', GOLD, 2.400)}{b(-10, -3, 20, 14, 2.500, RED)}{b(-11.500, -7, 23, 6, 2, RED_D)}{b(-2, -7, 4, 18, 0, GOLD)}</>;
