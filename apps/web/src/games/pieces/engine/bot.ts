import { aim, dropOn, playing, take, turn } from './game';
import { keyOf, standsAs } from './shapes';
import type { GameState, Piece } from './types';

/**
 * A player for the tests and the dev tools' autopilot. It works from what a child sees: it looks at a piece's shape
 * and size, finds an empty outline that looks the same, turns the piece until it stands as the outline does, and
 * puts it there, through the same input as a finger: one touch every fifth of a second.
 */
export const BOT_PACE = 12;

/** The empty outline a piece looks like (by its shape and size alone), or -1. */
export function seen(s: GameState, p: Piece): number {
  const key = keyOf(p);
  return s.picture.slots.findIndex((slot, i) => s.filled[i]! < 0 && keyOf(slot) === key);
}

/**
 * One move. `careless`: every piece is first let go at an outline it does not fit (another one, or its own before it
 * is turned), as a child who guesses would; then put right.
 */
export function botMove(s: GameState, careless = false): void {
  if (!playing(s) || s.step % BOT_PACE !== 0) return;
  // the piece in hand, or the next of the tray in the order it lies
  const p = s.pieces[s.held] ?? s.pieces.filter((q) => q.at < 0).sort((a, b) => a.cell - b.cell)[0];
  if (!p) return;
  if (s.held !== p.id) { take(s, p.id); return; }
  const to = seen(s, p);
  if (to < 0) return;
  const slot = s.picture.slots[to]!;
  if (careless && p.wrongs === 0) {
    const other = s.picture.slots.findIndex((q, i) => s.filled[i]! < 0 && keyOf(q) !== keyOf(p) && aim(s, p, q.x, q.y).fit < 0);
    // (the last piece has no other outline left: it can only be wrong by standing another way)
    if (other >= 0) { dropOn(s, p.id, other); return; }
    if (!standsAs(p.shape, p.rot, slot.rot)) { dropOn(s, p.id, to); return; }
  }
  if (!standsAs(p.shape, p.rot, slot.rot)) { turn(s, p.id); return; }
  dropOn(s, p.id, to);
}
