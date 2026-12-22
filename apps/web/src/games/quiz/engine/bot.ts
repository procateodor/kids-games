/**
 * The bot (D-196): it „reads” the right answer from the state and gives it after a short pause, as a child who knows
 * would, then goes on. It never asks for help, so a round it plays ends with all three stars.
 */
import { answer, current, next } from './game';
import type { GameState } from './types';

/** How long the bot looks at a question, at its fact, and at the facts read again (in steps of a sixtieth of a second). */
export const BOT = { read: 36, fact: 30, review: 40 } as const;

export function botMove(s: GameState): void {
  if (s.status !== 'playing' || s.input) return;
  if (s.phase === 'ask') { if (s.since >= BOT.read) answer(s, current(s).right); return; }
  if (s.since >= (s.phase === 'shown' ? BOT.fact : BOT.review)) next(s);
}
