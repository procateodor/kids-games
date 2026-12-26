import type { ComponentType } from 'react';
import { cn } from '@poiana/ui';

/*
 * The small signs of a game, one set (D-269): a goal's line on the start card, the same thing's reading in the bar, and
 * the powers in the band under it. Before this each game brought its own: thin black lines stood in one list with the
 * coloured target and clock, and one power (slower) was a clock, a snail, an hourglass or a snowflake. The powers are in
 * powers.tsx: a game that has none does not load them.
 */

/** What a sign is about; each has its own colour, whatever the game. */
const DISC = {
  /** Time, or that there is none. */
  time: 'bg-blue-500 [--lip:var(--color-blue-700)]',
  /** What a run is spent on: moves, turns, bubbles, letters. */
  moves: 'bg-green-500 [--lip:var(--color-green-700)]',
  /** What can still be lost before the run ends (one more chance is the same pink). */
  lives: 'bg-pink-500 [--lip:var(--color-pink-600)]',
  /** A help. */
  help: 'bg-purple-500 [--lip:var(--color-purple-700)]',
  /** Something of this level alone: a rule, a prize, a visitor. */
  news: 'bg-orange-500 [--lip:var(--color-orange-700)]',
  /** Mistakes made. */
  wrong: 'bg-red-500 [--lip:var(--color-red-700)]',
} as const;

/**
 * A line sign as a small sticker beside the target, the clock and the cup: white on a disc with a lip. The disc fills
 * its box as theirs do (nine tenths, as `signBox` in packages/ui), so a list or a row of them reads as one set.
 */
export function Sign({ icon: Icon, of }: { icon: ComponentType<{ className?: string; strokeWidth?: number }>; of: keyof typeof DISC }) {
  return (
    <Icon aria-hidden strokeWidth={3} data-sign={of}
      className={cn('rounded-full border-[1.25px] border-transparent bg-clip-padding p-[3px] text-white shadow-none [background-image:linear-gradient(to_top,var(--lip)_1.5px,transparent_1.5px)]', DISC[of])} />
  );
}
