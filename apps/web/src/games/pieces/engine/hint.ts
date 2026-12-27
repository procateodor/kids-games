import { playing, targetOf } from './game';
import type { GameState, Piece } from './types';

/** The piece the hand would show the way for (D-275): the one in hand, else the one let go wrongly most often, else the first left in the tray. */
export function pieceToShow(s: GameState): Piece | null {
  if (!playing(s)) return null;
  const left = s.pieces.filter((p) => p.at < 0 && targetOf(s, p) >= 0).sort((a, b) => b.wrongs - a.wrongs || a.cell - b.cell);
  return left.find((p) => p.id === s.held) ?? left[0] ?? null;
}

/** The hand shows it: the picture's own (it nods at a piece that must be turned first, else glides to its outline), and stays till the piece is home. */
export function showPiece(s: GameState): boolean {
  const p = pieceToShow(s);
  if (!p) return false;
  s.hand = p.id;
  s.rev++;
  return true;
}
