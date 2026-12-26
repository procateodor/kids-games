import type { ReactNode } from 'react';
import { Magnet, Shield, Snail } from 'lucide-react';
import { cn } from '@poiana/ui';

/*
 * The small signs of a game, one set (D-269): a goal's line on the start card, the same thing's reading in the bar, and
 * the powers in the band under it. Before this each game brought its own: thin black lines stood in one list with the
 * coloured target and clock, and one power (slower) was a clock, a snail, an hourglass or a snowflake.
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
export function Sign({ icon: Icon, of }: { icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; of: keyof typeof DISC }) {
  return (
    <Icon aria-hidden strokeWidth={3} data-sign={of}
      className={cn('rounded-full border-[1.25px] border-transparent bg-clip-padding p-[3px] text-white shadow-none [background-image:linear-gradient(to_top,var(--lip)_1.5px,transparent_1.5px)]', DISC[of])} />
  );
}

/** How many times a key may still be pressed, on its corner. */
export const KeyCount = ({ n }: { n: number }) => (
  <span aria-hidden className="absolute -top-2 -right-2 grid h-6 min-w-6 place-items-center rounded-full border-2 border-(--neutral-edge) bg-card px-1 text-caption font-black text-heading tabular-nums">{n}</span>
);

/** A power's colours as full class names (so Tailwind sees them): its words, its ring and its soft ground. */
export interface PowerLook { text: string; ring: string; soft: string }
export const LOOK = {
  blue: { text: 'text-blue-700 dark:text-blue-300', ring: 'text-blue-500', soft: 'bg-blue-50 dark:bg-blue-500/15' },
  /** A second blue, where a game has two. */
  deep: { text: 'text-blue-700 dark:text-blue-300', ring: 'text-blue-700 dark:text-blue-300', soft: 'bg-blue-50 dark:bg-blue-500/15' },
  red: { text: 'text-red-700 dark:text-red-300', ring: 'text-red-500', soft: 'bg-red-50 dark:bg-red-500/15' },
  purple: { text: 'text-purple-700 dark:text-purple-200', ring: 'text-purple-500', soft: 'bg-purple-50 dark:bg-purple-500/15' },
  gold: { text: 'text-gold-700 dark:text-gold-500', ring: 'text-gold-500', soft: 'bg-warning-soft' },
  green: { text: 'text-green-700 dark:text-green-300', ring: 'text-green-500', soft: 'bg-green-50 dark:bg-green-500/15' },
  orange: { text: 'text-orange-700 dark:text-orange-300', ring: 'text-orange-500', soft: 'bg-orange-50 dark:bg-orange-500/15' },
  pink: { text: 'text-pink-600 dark:text-pink-500', ring: 'text-pink-500', soft: 'bg-pink-50 dark:bg-pink-500/15' },
} as const satisfies Record<string, PowerLook>;

/** A power in the band: its sign and its colours. */
export interface PowerUi { icon: ReactNode; look: PowerLook }

/** The powers that several games share: the same sign and colour in each, as on the tokens (kit/token.ts) and in the shop. */
export const POWER = {
  shield: { icon: <Shield aria-hidden />, look: LOOK.blue },
  magnet: { icon: <Magnet aria-hidden />, look: LOOK.red },
  slow: { icon: <Snail aria-hidden />, look: LOOK.purple },
  double: { icon: '×2', look: LOOK.gold },
} as const satisfies Record<string, PowerUi>;
