import { asking, current, tellTotal } from './game';
import type { GameState } from './types';

/**
 * „Arată-mi” (D-275): what a second wrong try brings, for a child who only looks. The game counts aloud where counting shows the way (or
 * pairs the card's dots, or shows both groups' numbers), and the right thing to touch is pointed at. It is no wrong try: nothing is
 * counted, and the task comes back no second time for it.
 */
export function showWay(s: GameState): boolean {
  if (!asking(s)) return false;
  const t = current(s);
  if (t.form === 'give' || t.form === 'fill') s.paired = true;
  if (s.teach < 0) s.teach = 0;
  else if (s.told && s.told >= tellTotal(t)) { s.teach = 0; s.told = 0; }
  s.hint = true;
  s.rev++;
  return true;
}
