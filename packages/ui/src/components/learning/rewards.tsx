import * as React from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotionConfig, useTransform } from 'motion/react';
import { Check, Lock } from 'lucide-react';
import { cn } from '../../lib/cn';
import { wholeCount } from '../../lib/numbers';
import { Button } from '../button';
import { BadgeArt, ChestArt, type BadgeTier, type ChestState } from './art';
import { INSTANT, SPRING_POP } from './tones';

/* ---------- RewardChest ---------- */

const CHEST_SIZE = { sm: 64, md: 96, lg: 140 } as const;
const CHEST_SR: Record<ChestState, string> = { closed: 'Cufăr închis', ready: 'Cufăr gata de deschis', opening: 'Se deschide cufărul', open: 'Cufăr deschis' };

export interface RewardChestProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onClick'> {
  state: ChestState;
  /** What was inside, shown above the open chest ("+20" with a gem). */
  reward?: React.ReactNode;
  size?: keyof typeof CHEST_SIZE;
  /** Makes a ready chest a button. */
  onOpen?: () => void;
  /** Called when the opening animation has played (move the state to `open` here). */
  onOpenComplete?: () => void;
  /** Accessible name of the open button. */
  openLabel?: string;
}

/**
 * A reward chest: closed; ready (wiggles in a slow halo, tappable); opening (the lid bounces, sparkles burst); open,
 * with the reward popping out above it.
 */
export function RewardChest({ state, reward, size = 'md', onOpen, onOpenComplete, openLabel = 'Deschide cufărul', className, ...props }: RewardChestProps) {
  const reduce = useReducedMotionConfig();
  const px = CHEST_SIZE[size];
  React.useEffect(() => {
    if (state !== 'opening' || !onOpenComplete) return;
    const t = window.setTimeout(onOpenComplete, reduce ? 0 : 850);
    return () => window.clearTimeout(t);
  }, [state, onOpenComplete, reduce]);

  const art = <ChestArt state={state} size={px} />;
  return (
    <div data-slot="reward-chest" data-state={state} className={cn('relative inline-grid justify-items-center', className)} {...props}>
      <div className="relative grid h-10 place-items-end">
        <AnimatePresence>
          {state === 'open' && reward != null && (
            <motion.div
              className="inline-flex items-center gap-1 text-h2 font-black text-heading [&_svg]:size-7"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.4 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={reduce ? INSTANT : SPRING_POP}
            >
              {reward}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {state === 'ready' && onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={openLabel}
          className="rounded-2xl transition-transform duration-150 ease-(--ease-spring) hover:-translate-y-0.5 active:translate-y-0.5"
        >
          {art}
        </button>
      ) : (
        <span role="img" aria-label={CHEST_SR[state]}>{art}</span>
      )}
      <span className="sr-only" aria-live="polite">{state === 'open' ? CHEST_SR.open : ''}</span>
    </div>
  );
}

/* ---------- DailyQuestCard ---------- */

export type QuestStatus = 'in-progress' | 'ready' | 'claimed';

export interface DailyQuestCardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** The quest's art (a stat icon). */
  icon: React.ReactNode;
  title: React.ReactNode;
  value: number;
  max: number;
  /** Defaults from value/max: `ready` when full; pass `claimed` after the claim. */
  status?: QuestStatus;
  onClaim?: () => void;
  claimLabel?: string;
  claimedLabel?: string;
  /** Under the bar while the quest is under way: the way to where it is done (a link as a key). */
  action?: React.ReactNode;
}

/**
 * A daily quest as a row (Duolingo's): a big icon, the title, and a gold bar with the count that ends square before
 * the reward chest (the bar's goal is the chest). Ready: the chest wiggles and a claim key comes under the row; claimed:
 * the chest is open with a check. Rows sit in a card, one under another, with a line between.
 */
export function DailyQuestCard({ icon, title, value, max, status: statusProp, onClaim, claimLabel = 'Ia recompensa', claimedLabel = 'Primită', action, className, ...props }: DailyQuestCardProps) {
  const status: QuestStatus = statusProp ?? (value >= max ? 'ready' : 'in-progress');
  // claimed here, just now: „Primită” keeps the key's height, or everything under the quest jumped up under the finger
  // (D-276). Come upon already claimed, the row is as low as its words
  const [offered, setOffered] = React.useState(false);
  if (status === 'ready' && onClaim && !offered) setOffered(true);
  return (
    <div data-slot="daily-quest" data-status={status} className={cn('py-3', className)} {...props}>
      <div className="flex items-start gap-4 max-[19rem]:flex-col max-[19rem]:items-stretch max-[19rem]:gap-1">
        <span className={cn('grid size-12 shrink-0 place-items-center [&_svg]:size-10', status === 'claimed' && 'opacity-70')}>{icon}</span>
        <div className="grid min-w-0 flex-1 gap-2">
          <p className={cn('text-body font-extrabold leading-snug', status === 'claimed' ? 'text-muted-foreground' : 'text-heading')}>{title}</p>
          {/* the bar ends square, a gap, then its goal: the chest */}
          <GoalBar value={value} max={max} label={typeof title === 'string' ? title : 'Progresul misiunii'} end={
            <span className="relative">
              <ChestArt fit size={34} className="h-auto w-[2.125rem]" state={status === 'claimed' ? 'open' : status === 'ready' ? 'ready' : 'closed'} />
              {status === 'claimed' && (
                <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-green-500 text-white ring-2 ring-card [&_svg]:size-3.5 [&_svg]:stroke-[3.5]">
                  <Check aria-hidden />
                </span>
              )}
            </span>
          } />
          {status === 'in-progress' && action}
          {status === 'ready' && onClaim && (
            // the key comes up as the quest is done (D-180): the bar's light crosses it and the key rises under it
            <Button variant="gold" block onClick={onClaim} className="motion-safe:animate-rise">{claimLabel}</Button>
          )}
          {status === 'claimed' && (
            <p className={cn('flex items-center gap-1.5 text-small font-extrabold text-success-text [&_svg]:size-4 [&_svg]:stroke-[3]', offered && 'min-h-(--control-md)')}>
              <Check aria-hidden /> {claimedLabel}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export interface GoalBarProps {
  value: number;
  max: number;
  /** The bar's accessible name (what it measures). */
  label: string;
  /** The fill's colour. */
  tone?: 'gold' | 'green';
  /** What the bar leads to, after a small gap: a chest, a trophy, a bolt. */
  end?: React.ReactNode;
  /** Thicker, with the count inside (default), or a slim bar without it. */
  size?: 'md' | 'sm';
  className?: string;
}

const GOAL_FILL = { gold: 'bg-gold-500', green: 'bg-green-500' } as const;
/* the count where it lies on the fill: a deeper shade of the fill's own colour rather than near-black (owner's note),
   deep enough to read on it (about 5:1; the palette's darkest green is only 2.5:1 on its 500) */
const GOAL_INK = {
  gold: 'text-[color-mix(in_oklab,var(--color-gold-800)_75%,black)]',
  green: 'text-[color-mix(in_oklab,var(--color-green-800)_55%,black)]',
} as const;

/**
 * A bar towards a goal (D-128, Duolingo's): a grey track that ends square, a gap of a few pixels, then the goal's icon
 * (a little taller than the bar, centred on it). The fill
 * is flat with one light stripe along its top; the md bar shows the count inside, in the heading colour over the track
 * and in a deeper shade of the fill over the fill, digit by digit as the fill passes under it (D-156: the whole count turned dark once
 * the bar was half full, so half of it was dark ink on the night theme's dark track). The count is the bar's value
 * for screen readers.
 */
export function GoalBar({ value, max, label, tone = 'gold', end, size = 'md', className }: GoalBarProps) {
  // the app's motion setting (an app's MotionConfig) as well as the system's
  const reduce = !!useReducedMotionConfig();
  const v = Math.max(0, Math.min(value, max));
  const pct = max > 0 ? (v / max) * 100 : 0;
  const md = size === 'md';
  // the count rolls with the fill (D-180): from where it was to the new value over the fill's own glide; still on first
  // paint and with motion off
  const count = useMotionValue(v);
  // (the fill's own 500 ms and curve, `GLIDE`; rounded down going up, so the last number comes as the fill arrives,
  // not while it still has ground to cover: rounded to the nearest, „20/20” showed with the fill at two thirds)
  const target = React.useRef(v);
  target.current = v;
  const rounded = useTransform(count, (n) => wholeCount(n <= target.current ? Math.floor(n + 1e-6) : Math.ceil(n - 1e-6)));
  React.useEffect(() => {
    if (reduce) { count.set(v); return; }
    const c = animate(count, v, { duration: 0.5, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [v, reduce, count]);
  // a bar that fills while it is shown (a quest made ready, today's goal met) has a band of light cross it once; the
  // chest at its end stays still (product owner: no wiggle on the chest)
  const full = max > 0 && v >= max;
  const [wasFull, setWasFull] = React.useState(full);
  const [sweeps, setSweeps] = React.useState(0);
  if (wasFull !== full) {
    setWasFull(full);
    if (full) setSweeps((n) => n + 1);
  }
  // (one box: the count sits in a grid cell, where loose text would make cells of its own)
  const shown = <span><motion.span>{rounded}</motion.span>/{wholeCount(max)}</span>;
  return (
    <div data-slot="goal-bar" className={cn('flex min-w-0 items-center gap-0.5', className)}>
      {/* the track is a container, so the count inside the fill can be as wide as the track whatever the fill's own width;
          `isolate` keeps the rounded clip on the sliding fill in WebKit */}
      <div role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={v} aria-valuetext={`${wholeCount(v)} / ${wholeCount(max)}`} aria-label={label}
        className={cn('relative isolate min-w-0 flex-1 overflow-hidden rounded-l-full bg-track [container-type:inline-size]', md ? 'h-5' : 'h-3')}>
        {md && <span aria-hidden className="absolute inset-0 grid place-items-center text-caption font-black tabular-nums text-heading">{shown}</span>}
        {/* The fill glides (D-180): it is as wide as the track and slid to the left by what is still to do, so a change
            moves it by `translate` alone (no width animated, nothing laid out again on each frame). What lies on it, the
            stripe and the count, is slid back by the same share of the same width on the same timing, so it stays put
            over the track while the fill's end passes under it. */}
        <div className={cn('absolute inset-0 overflow-hidden', GOAL_FILL[tone], GLIDE)} style={{ translate: `${pct - 100}% 0` }}>
          {/* the stripe: from 8 px in at the track's left to 4 px short of the fill's end, rounded at both ends (its
              right end is the rounded clip that travels with the fill). Always there, hidden on a short fill, so its
              slide never starts out of step with the fill's */}
          <span aria-hidden className={cn('absolute left-0 right-1 overflow-hidden rounded-r-full', md ? 'top-1 h-1.5' : 'top-0.5 h-1', pct <= 8 && 'opacity-0')}>
            <span className={cn('absolute inset-y-0 left-0 w-[100cqw]', GLIDE)} style={{ translate: `${100 - pct}% 0` }}>
              <span className="absolute inset-y-0 left-2 right-0 rounded-l-full bg-white/35" />
            </span>
          </span>
          {/* the same count in the fill's deeper shade, lying on the fill and cut by it: each part of a digit takes the colour of what is
              under it. It comes after the stripe, so the stripe passes behind the digits, not over them (D-159) */}
          {md && <span aria-hidden className={cn('absolute inset-y-0 left-0 grid w-[100cqw] place-items-center text-caption font-black tabular-nums', GOAL_INK[tone], GLIDE)}
            style={{ translate: `${100 - pct}% 0` }}>{shown}</span>}
        </div>
        {sweeps > 0 && !reduce && (
          <span key={sweeps} aria-hidden className="pointer-events-none absolute inset-0 animate-sweep">
            <span className="absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-transparent via-white/70 to-transparent dark:via-white/40" />
          </span>
        )}
      </div>
      {end && <span aria-hidden className="grid shrink-0 place-items-center">{end}</span>}
    </div>
  );
}
/** The goal bar's glide: half a second, easing out (the fill and what is slid back on it share it exactly). */
const GLIDE = 'transition-[translate] duration-500 ease-(--ease-out) motion-reduce:transition-none';

/* ---------- AchievementTile ---------- */

const TIER_NAME: Record<BadgeTier, string> = { bronze: 'Bronz', silver: 'Argint', gold: 'Aur', legendary: 'Legendar' };

/** The words on an achievement's bar, in another language (Romanian by default). */
export interface AchievementLabels { locked: string; tiers: Record<BadgeTier, string>; /** The tag of one just won. */ fresh?: string }
const RO_ACHIEVEMENT_LABELS: AchievementLabels = { locked: 'Blocat', tiers: TIER_NAME, fresh: 'Nou!' };

export interface AchievementTileProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title: React.ReactNode;
  description?: React.ReactNode;
  tier?: BadgeTier;
  /** The emblem (a lucide icon). */
  icon: React.ReactNode;
  locked?: boolean;
  /** @deprecated the tier's name says the level (product owner: „Niv 1” on bronze was redundant); no longer shown. */
  level?: number;
  /** Progress to the next tier. */
  progress?: { value: number; max: number };
  /** The badge the bar leads to: drawn at its end, in its own colours. */
  next?: BadgeTier;
  labels?: AchievementLabels;
  /** Play the unlock: the badge pops and shines, a "NOU!" tag appears. */
  justUnlocked?: boolean;
}

/** An achievement: an SVG badge in its tier (bronze, silver, gold, legendary purple; grey when locked, with a lock or, when its bar leads to the badge itself, with its emblem), its title and the way to the next tier. */
export function AchievementTile({ title, description, tier = 'gold', icon, locked = false, level: _level, progress, next, labels = RO_ACHIEVEMENT_LABELS, justUnlocked = false, className, ...props }: AchievementTileProps) {
  const reduce = useReducedMotionConfig();
  const pop = justUnlocked && !locked && !reduce;
  const status = locked ? labels.locked : labels.tiers[tier];
  return (
    <div data-slot="achievement" className={cn('slab-border flex items-center gap-4 rounded-2xl bg-card p-4 max-[22.4rem]:gap-3 max-[22.4rem]:p-3 max-[19rem]:flex-col max-[19rem]:items-stretch max-[19rem]:gap-2 max-[19rem]:p-3', className)} {...props}>
      <motion.div
        className="relative overflow-visible max-[19rem]:self-center"
        initial={pop ? { scale: 0.3, rotate: -14, opacity: 0 } : false}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={pop ? SPRING_POP : INSTANT}
      >
        <BadgeArt tier={tier} locked={locked} size={68} icon={locked && !next ? <Lock aria-hidden /> : icon} />
        {pop && (
          <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden [clip-path:polygon(50%_0,100%_25%,100%_75%,50%_100%,0_75%,0_25%)]">
            <span className="absolute inset-y-0 w-1/3 -skew-x-12 bg-white/60 animate-shine dark:bg-white/20" />
          </span>
        )}
      </motion.div>
      <div className="grid min-w-0 flex-1 gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className={cn('text-h3 font-extrabold', locked && !next ? 'text-muted-foreground' : 'text-heading')}>{title}</p>
          {justUnlocked && !locked && <span className="rounded-full bg-super-soft px-2 py-0.5 text-caption font-black uppercase tracking-[0.06em] text-super-text">{labels.fresh ?? RO_ACHIEVEMENT_LABELS.fresh}</span>}
        </div>
        {description && <p className="text-small text-muted-foreground">{description}</p>}
        {progress && (
          // (the next medal stands against the end of its bar, as the chest does)
          <div className="mt-1 grid grid-cols-[minmax(0,1fr)] gap-1.5">
            <div aria-hidden className={cn('flex flex-wrap items-baseline justify-between gap-x-3', next && 'pr-8')}>
              <span className="text-caption font-extrabold uppercase tracking-[0.06em] text-muted-foreground">{status}</span>
              <span className="text-small font-extrabold tabular-nums text-muted-foreground">{progress.value}/{progress.max}</span>
            </div>
            <GoalBar size="sm" value={progress.value} max={progress.max} label={status} className={next ? undefined : '[&>div]:rounded-full'}
              end={next && <BadgeArt data-next-badge={next} tier={next} size={32} icon={icon} className="relative -my-2.5 -ml-1" />} />
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- StickerTile ---------- */

export type StickerState = 'earned' | 'new' | 'golden' | 'missing';
const DIE_CUT = '[filter:drop-shadow(2px_0_0_white)_drop-shadow(-2px_0_0_white)_drop-shadow(0_2px_0_white)_drop-shadow(0_-2px_0_white)_drop-shadow(0_3px_0_rgb(0_0_0/0.14))]';
const DIE_CUT_GOLD = '[filter:drop-shadow(2px_0_0_var(--color-gold-500))_drop-shadow(-2px_0_0_var(--color-gold-500))_drop-shadow(0_2px_0_var(--color-gold-500))_drop-shadow(0_-2px_0_var(--color-gold-500))_drop-shadow(0_3px_0_var(--color-gold-600))]';
const SILHOUETTE = '[filter:brightness(0)_opacity(0.14)] dark:[filter:brightness(0)_invert(1)_opacity(0.16)]';

export interface StickerTileProps extends React.HTMLAttributes<HTMLElement> {
  state: StickerState;
  /** The sticker's drawing (an SVG). */
  art: React.ReactNode;
  name: React.ReactNode;
  size?: 'sm' | 'md';
  /** Text for the "new" tag. */
  newLabel?: string;
}

/** A collectible sticker: earned (die-cut, slightly tilted), new (shine and tag), golden (gold edge, shimmer), missing (a silhouette and a dashed slot). */
export function StickerTile({ state, art, name, size = 'md', newLabel = 'Nou', className, ...props }: StickerTileProps) {
  const reduce = useReducedMotionConfig();
  const missing = state === 'missing';
  const box = size === 'sm' ? 'w-28 p-3 [&_[data-art]]:size-16' : 'w-36 p-4 [&_[data-art]]:size-20';
  return (
    <figure
      data-slot="sticker"
      data-state={state}
      className={cn(
        'relative m-0 grid justify-items-center gap-2 overflow-hidden rounded-2xl',
        box,
        missing && 'border-2 border-dashed border-border-strong bg-muted',
        state === 'earned' && 'border-2 border-b-4 border-card-edge bg-card',
        state === 'new' && 'border-2 border-b-4 border-blue-300 bg-card',
        state === 'golden' && 'border-2 border-b-4 border-gold-500 bg-warning-soft',
        className,
      )}
      {...props}
    >
      <motion.span
        data-art
        className={cn('grid place-items-center [&>svg]:size-full', missing ? SILHOUETTE : state === 'golden' ? DIE_CUT_GOLD : DIE_CUT)}
        initial={false}
        animate={{ rotate: missing ? 0 : state === 'golden' ? 3 : -4 }}
        whileHover={missing || reduce ? undefined : { rotate: 0, scale: 1.08 }}
        transition={SPRING_POP}
      >
        {art}
      </motion.span>
      {(state === 'new' || state === 'golden') && (
        <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
          <span className={cn('absolute inset-y-0 w-1/4 -skew-x-12 animate-shine', state === 'golden' ? 'bg-white/70 dark:bg-white/30' : 'bg-white/50 dark:bg-white/15')} />
        </span>
      )}
      {state === 'new' && <span className="absolute right-2 top-2 rounded-full bg-blue-500 px-2 py-0.5 text-[0.6875rem] font-black uppercase tracking-[0.06em] text-white">{newLabel}</span>}
      <figcaption className={cn('text-center text-small font-extrabold', missing ? 'text-muted-foreground' : 'text-heading', state === 'golden' && 'text-warning-text')}>
        {missing ? <><span aria-hidden>? ? ?</span><span className="sr-only">Abțibild încă negăsit</span></> : name}
      </figcaption>
    </figure>
  );
}
