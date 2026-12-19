import * as React from 'react';
import { AnimatePresence, animate, motion, useAnimate, useMotionValue, useReducedMotion, useTransform } from 'motion/react';
import { Check } from 'lucide-react';
import { cn } from '../../lib/cn';
import { BoltIcon, FlameIcon, GemIcon, HeartIcon, StarIcon } from './art';
import { INSTANT, SPRING_POP } from './tones';

/* ---------- StatPill ---------- */

export type StatKind = 'streak' | 'gems' | 'hearts' | 'xp' | 'stars';

const KIND: Record<StatKind, { Icon: React.ComponentType<{ className?: string }>; text: string; label: string }> = {
  streak: { Icon: FlameIcon, text: 'text-orange-600 dark:text-orange-500', label: 'zile la rând' },
  gems: { Icon: GemIcon, text: 'text-blue-600 dark:text-blue-500', label: 'pietre prețioase' },
  hearts: { Icon: HeartIcon, text: 'text-red-600 dark:text-red-500', label: 'scuturi' },
  xp: { Icon: BoltIcon, text: 'text-gold-600 dark:text-gold-500', label: 'puncte XP' },
  stars: { Icon: StarIcon, text: 'text-gold-600 dark:text-gold-500', label: 'stele' },
};
/** How each icon answers a rise: the flame flickers, the gem spins and sparkles, the heart beats, the bolt jolts. */
const REACT: Record<StatKind, { keyframes: Record<string, number[]>; duration: number; sparks?: string }> = {
  streak: { keyframes: { scaleY: [1, 1.3, 0.9, 1.15, 1], scaleX: [1, 0.9, 1.08, 0.96, 1], rotate: [0, -6, 6, -3, 0] }, duration: 0.7 },
  gems: { keyframes: { scale: [1, 1.35, 1], rotate: [0, -18, 14, 0] }, duration: 0.6, sparks: 'bg-blue-300' },
  hearts: { keyframes: { scale: [1, 1.35, 0.95, 1.22, 1] }, duration: 0.7 },
  xp: { keyframes: { scale: [1, 1.4, 1], rotate: [0, 16, -10, 0], y: [0, -3, 0] }, duration: 0.5, sparks: 'bg-gold-500' },
  stars: { keyframes: { scale: [1, 1.35, 1], rotate: [0, -10, 0] }, duration: 0.45, sparks: 'bg-gold-500' },
};
const SPARK_DIRS = [[-1, -1], [1, -1], [0, -1.3], [-1.2, 0.3], [1.2, 0.3]] as const;

const SIZE = {
  sm: { icon: 'size-5', num: 'text-h3', pill: 'h-9 px-2.5 gap-1' },
  md: { icon: 'size-7', num: 'text-h2', pill: 'h-11 px-3 gap-1.5' },
  lg: { icon: 'size-9', num: 'text-h1', pill: 'h-14 px-4 gap-2' },
} as const;

export interface StatPillProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'> {
  kind: StatKind;
  value: number;
  size?: keyof typeof SIZE;
  /** `plain` (icon and number, for top bars) or `pill` (on a small slab). */
  variant?: 'plain' | 'pill';
  /** Greyed out: nothing yet today (never a penalty). */
  inactive?: boolean;
  /** What the number counts, for screen readers (defaults per kind, Romanian). */
  label?: string;
  /** Pop a "+N" when the value rises (default on). */
  showDelta?: boolean;
  /** Say the number and what it counts to screen readers (default); off when a key around the pill is named instead. */
  announce?: boolean;
}

/**
 * A stat: its icon and a number that counts up when it changes, with a "+N" that pops and floats away when it rises.
 * The icon answers a rise in its own way (the flame flickers, the gem spins and sparkles, the heart beats, the bolt
 * jolts), and a live streak's flame breathes. Nothing moves when motion is reduced.
 */
export function StatPill({ kind, value, size = 'md', variant = 'plain', inactive = false, label, showDelta = true, announce = true, className, ...props }: StatPillProps) {
  const reduce = useReducedMotion();
  const { Icon, text, label: defaultLabel } = KIND[kind];
  const s = SIZE[size];
  const mv = useMotionValue(value);
  const shown = useTransform(mv, (v) => Math.round(v).toLocaleString('ro-RO'));
  const [icon, animateIcon] = useAnimate<HTMLSpanElement>();
  const prev = React.useRef(value);
  const seq = React.useRef(0);
  const [delta, setDelta] = React.useState<{ id: number; n: number } | null>(null);
  const [sparks, setSparks] = React.useState(0);
  // a live streak's flame breathes; nothing moves when motion is reduced
  const alive = kind === 'streak' && !inactive && value > 0 && !reduce;

  React.useEffect(() => {
    const from = prev.current;
    prev.current = value;
    if (from === value) return;
    if (value > from) {
      if (showDelta) setDelta({ id: ++seq.current, n: value - from });
      if (!reduce && icon.current) {
        const r = REACT[kind];
        void animateIcon(icon.current, r.keyframes, { duration: r.duration, ease: 'easeOut' });
        if (r.sparks) setSparks(++seq.current);
      }
    }
    if (reduce) {
      mv.set(value);
      return;
    }
    const controls = animate(mv, value, { duration: Math.min(1.1, 0.35 + Math.abs(value - from) * 0.03), ease: 'easeOut' });
    return () => controls.stop();
  }, [value, reduce, showDelta, mv, animateIcon, icon, kind]);

  return (
    <span
      data-slot="stat-pill"
      className={cn(
        'relative inline-flex shrink-0 items-center font-black tabular-nums leading-none',
        s.num,
        variant === 'pill' ? cn('slab-border rounded-full bg-card', s.pill) : 'gap-1.5',
        inactive ? 'text-subtle' : text,
        className,
      )}
      {...props}
    >
      <span ref={icon} className={cn('relative inline-grid origin-bottom', inactive && 'opacity-60 grayscale')}>
        {alive ? (
          <motion.span className="inline-grid origin-bottom" animate={{ scaleY: [1, 1.07, 0.98, 1], scaleX: [1, 0.97, 1.02, 1] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}>
            <Icon className={s.icon} />
          </motion.span>
        ) : <Icon className={s.icon} />}
        <AnimatePresence>
          {sparks > 0 && REACT[kind].sparks && SPARK_DIRS.map(([dx, dy], k) => (
            <motion.span
              key={`${sparks}-${k}`}
              aria-hidden
              className={cn('pointer-events-none absolute left-1/2 top-1/2 size-1.5 rounded-full', REACT[kind].sparks)}
              initial={{ x: '-50%', y: '-50%', scale: 0, opacity: 1 }}
              animate={{ x: `calc(-50% + ${dx * 16}px)`, y: `calc(-50% + ${dy * 16}px)`, scale: [0, 1.2, 0], opacity: [1, 1, 0] }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              onAnimationComplete={() => { if (k === 0) setSparks((n) => (n === sparks ? 0 : n)); }}
            />
          ))}
        </AnimatePresence>
      </span>
      <motion.span aria-hidden>{shown}</motion.span>
      {announce && <span className="sr-only">{value} {label ?? defaultLabel}</span>}
      <AnimatePresence>
        {delta && (
          <motion.span
            key={delta.id}
            aria-hidden
            className={cn('pointer-events-none absolute -top-2 right-0 text-body font-black', text)}
            initial={{ opacity: 0, y: 6, scale: 0.6 }}
            animate={reduce ? { opacity: [0, 1, 0], y: 0, scale: 1 } : { opacity: [0, 1, 1, 0], y: -28, scale: 1 }}
            transition={reduce ? { duration: 1 } : { duration: 1.1, ease: 'easeOut', scale: SPRING_POP }}
            onAnimationComplete={() => setDelta((d) => (d?.id === delta.id ? null : d))}
          >
            +{delta.n}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/* ---------- StreakWeek ---------- */

/** played; today (not played yet, inviting); today-played; not-played (a past day without play: neutral, never punished); future. */
export type StreakDayState = 'played' | 'today' | 'today-played' | 'not-played' | 'future';
export interface StreakDay {
  /** The short day name shown above ("L", "Ma"). */
  label: string;
  /** The full day name for screen readers ("luni"). */
  name?: string;
  state: StreakDayState;
}
const DAY_SR: Record<StreakDayState, string> = {
  played: 'ai jucat',
  today: 'azi, încă nu ai jucat',
  'today-played': 'azi, ai jucat',
  'not-played': 'pauză',
  future: 'urmează',
};
const isPlayed = (d?: StreakDay) => d?.state === 'played' || d?.state === 'today-played';

export interface StreakWeekProps extends React.HTMLAttributes<HTMLDivElement> {
  days: StreakDay[];
  /** What a screen reader hears for each day's state (Romanian by default). */
  stateLabels?: Record<StreakDayState, string>;
  /** The friendly headline ("3 zile la rând!"). */
  message?: React.ReactNode;
  /** A line under it ("Joacă azi și flacăra crește."). */
  hint?: React.ReactNode;
  /** Draw on a card slab (default) or bare. */
  card?: boolean;
}

/**
 * The week of play: seven day bubbles. Played days are orange and joined by a band; today invites with a dashed ring;
 * a day without play is a calm grey dot (no cross, no loss); the future is an outline.
 */
export function StreakWeek({ days, message, hint, card = true, stateLabels = DAY_SR, className, ...props }: StreakWeekProps) {
  const reduce = useReducedMotion();
  const anyToday = days.some((d) => d.state === 'today' || d.state === 'today-played');
  return (
    <div data-slot="streak-week" className={cn('grid gap-4', card && 'slab-border rounded-2xl bg-card p-4 sm:p-5', className)} {...props}>
      {(message || hint) && (
        <div className="flex items-center gap-3">
          <FlameIcon className={cn('size-11', !anyToday && 'grayscale')} />
          <div className="min-w-0">
            {message && <p className="text-h3 font-black text-heading">{message}</p>}
            {hint && <p className="text-small text-muted-foreground">{hint}</p>}
          </div>
        </div>
      )}
      <ol className="grid grid-cols-7">
        {days.map((day, i) => {
          const played = isPlayed(day);
          const joinLeft = played && isPlayed(days[i - 1]);
          const joinRight = played && isPlayed(days[i + 1]);
          const today = day.state === 'today' || day.state === 'today-played';
          return (
            <li key={i} className="grid justify-items-center gap-1.5" aria-current={today ? 'date' : undefined}>
              <span aria-hidden className={cn('text-caption font-extrabold', today ? 'text-orange-600 dark:text-orange-500' : 'text-muted-foreground')}>{day.label}</span>
              <span className="relative grid h-9 w-full place-items-center">
                {joinLeft && <span aria-hidden className="absolute left-0 right-1/2 top-1/2 h-7 -translate-y-1/2 bg-orange-50 dark:bg-orange-500/20" />}
                {joinRight && <span aria-hidden className="absolute left-1/2 right-0 top-1/2 h-7 -translate-y-1/2 bg-orange-50 dark:bg-orange-500/20" />}
                <motion.span
                  aria-hidden
                  className={cn(
                    'relative grid size-8 place-items-center rounded-full sm:size-9',
                    played && 'bg-orange-500 text-white [&_svg]:size-4 sm:[&_svg]:size-5 [&_svg]:stroke-[3.5]',
                    day.state === 'today-played' && 'outline-[3px] outline-offset-2 outline-orange-300',
                    day.state === 'today' && 'border-[3px] border-dashed border-orange-500 bg-card',
                    day.state === 'not-played' && 'bg-track',
                    day.state === 'future' && 'border-2 border-border bg-card',
                  )}
                  initial={played && !reduce ? { scale: 0.4, opacity: 0 } : false}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={reduce ? INSTANT : { ...SPRING_POP, delay: i * 0.05 }}
                >
                  {played && <Check aria-hidden />}
                  {day.state === 'not-played' && <span className="size-2 rounded-full bg-border-strong" />}
                </motion.span>
              </span>
              <span className="sr-only">{day.name ?? day.label}: {stateLabels[day.state]}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Romanian short day names, Monday first. */
export const RO_DAYS: Array<{ label: string; name: string }> = [
  { label: 'L', name: 'luni' },
  { label: 'Ma', name: 'marți' },
  { label: 'Mi', name: 'miercuri' },
  { label: 'J', name: 'joi' },
  { label: 'V', name: 'vineri' },
  { label: 'S', name: 'sâmbătă' },
  { label: 'D', name: 'duminică' },
];
