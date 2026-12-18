import * as React from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';

/**
 * TopBar (D-125): the strip over a lesson: a close key on the left, a progress slot that takes the middle, and a stats
 * slot on the right (shields, gems). Nothing here counts down or takes anything away: it only shows how far along the
 * child is. `TopBarStat` is an icon with a bold number, tinted by meaning.
 */
export interface TopBarProps extends React.HTMLAttributes<HTMLElement> {
  /** Called by the close key; without it no close key is drawn. */
  onClose?: () => void;
  closeLabel?: string;
  /** Replace the X (e.g. a back arrow). */
  closeIcon?: React.ReactNode;
  /** The middle: a progress bar, a step counter. */
  progress?: React.ReactNode;
  /** The right side: one or two `TopBarStat`s. */
  stats?: React.ReactNode;
}

export function TopBar({ onClose, closeLabel = 'Ieși din lecție', closeIcon, progress, stats, className, ...props }: TopBarProps) {
  return (
    <header data-slot="top-bar" className={cn('flex min-h-16 w-full items-center gap-3 px-3 py-2 sm:gap-5 sm:px-5', className)} {...props}>
      {onClose && (
        <button type="button" onClick={onClose} aria-label={closeLabel}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-subtle outline-none transition-[background-color,color,scale] duration-150 hover:bg-muted hover:text-foreground active:scale-90 [&_svg]:size-7 [&_svg]:stroke-[3]">
          {closeIcon ?? <X aria-hidden />}
        </button>
      )}
      <div data-slot="top-bar-progress" className="min-w-0 flex-1">{progress}</div>
      {stats && <div data-slot="top-bar-stats" className="flex shrink-0 items-center gap-3">{stats}</div>}
    </header>
  );
}

/** Icon tint and number colour per meaning; the numbers are large and bold, so 3:1 is the bar (AA large text). */
const statTone = {
  heart: { icon: 'text-red-500', value: 'text-red-600 dark:text-red-500' },
  gem: { icon: 'text-blue-500', value: 'text-blue-700 dark:text-blue-300' },
  gold: { icon: 'text-gold-500', value: 'text-gold-600 dark:text-gold-500' },
  streak: { icon: 'text-orange-500', value: 'text-orange-600 dark:text-orange-500' },
  super: { icon: 'text-purple-500', value: 'text-purple-600 dark:text-purple-500' },
} as const;

export interface TopBarStatProps extends React.HTMLAttributes<HTMLSpanElement> {
  icon: React.ReactNode;
  value: React.ReactNode;
  /** The colour by meaning. */
  tone?: keyof typeof statTone;
  /** Spoken name, e.g. "3 scuturi". */
  label: string;
}

export function TopBarStat({ icon, value, tone = 'gold', label, className, ...props }: TopBarStatProps) {
  return (
    <span data-slot="top-bar-stat" role="img" aria-label={label}
      className={cn('inline-flex h-11 items-center gap-1.5 text-h3 font-black leading-none tabular-nums', className)} {...props}>
      <span aria-hidden className={cn('grid place-items-center [&_svg]:size-7 [&_svg]:fill-current', statTone[tone].icon)}>{icon}</span>
      <span aria-hidden className={statTone[tone].value}>{value}</span>
    </span>
  );
}
