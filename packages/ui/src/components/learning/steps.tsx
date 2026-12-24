import * as React from 'react';
import { motion, useReducedMotionConfig } from 'motion/react';
import { Check, Lock } from 'lucide-react';
import { cn } from '../../lib/cn';
import { ChestArt, StarIcon, type ChestState } from './art';
import { INSTANT, SPRING_SOFT, TONE_FILL, type Tone } from './tones';

/* ---------- StepTracker ---------- */

export type StepState = 'done' | 'current' | 'upcoming' | 'locked';
export interface TrackerStep {
  label: React.ReactNode;
  state: StepState;
}
const STEP_SR: Record<StepState, string> = { done: 'gata', current: 'pasul de acum', upcoming: 'urmează', locked: 'blocat' };

export interface StepTrackerProps extends React.HTMLAttributes<HTMLOListElement> {
  steps: TrackerStep[];
  /** Words read to screen readers after each label (Romanian by default). */
  stateLabels?: Partial<Record<StepState, string>>;
}

/** A horizontal stepper for multi-step flows: done (green check), current (blue ring that breathes), upcoming, locked; with connectors that fill. */
export function StepTracker({ steps, stateLabels, className, ...props }: StepTrackerProps) {
  const reduce = useReducedMotionConfig();
  const sr = { ...STEP_SR, ...stateLabels };
  return (
    <ol data-slot="step-tracker" className={cn('flex w-full items-start', className)} {...props}>
      {steps.map((step, i) => {
        const prevDone = steps[i - 1]?.state === 'done';
        return (
          <li key={i} className="relative flex min-w-0 flex-1 flex-col items-center gap-2 text-center" aria-current={step.state === 'current' ? 'step' : undefined}>
            {i > 0 && (
              <span aria-hidden className="absolute right-1/2 top-5 h-1.5 w-full -translate-y-1/2 overflow-hidden rounded-full bg-track">
                <motion.span
                  className="absolute inset-0 origin-left rounded-full bg-green-500"
                  initial={false}
                  animate={{ scaleX: prevDone ? 1 : 0 }}
                  transition={reduce ? INSTANT : SPRING_SOFT}
                />
              </span>
            )}
            <span
              className={cn(
                'relative z-10 grid size-10 place-items-center rounded-full text-small font-black transition-colors duration-200',
                step.state === 'done' && 'bg-green-500 text-white shadow-[0_3px_0_var(--color-green-600)] [&_svg]:size-5 [&_svg]:stroke-[3.5]',
                step.state === 'current' && 'border-4 border-blue-500 bg-card text-blue-600 dark:text-blue-300',
                step.state === 'upcoming' && 'border-2 border-border-strong bg-card text-muted-foreground',
                step.state === 'locked' && 'bg-disabled text-disabled-foreground [&_svg]:size-4',
              )}
            >
              {step.state === 'current' && !reduce && (
                <motion.span
                  aria-hidden
                  className="absolute -inset-1 rounded-full border-4 border-blue-300"
                  animate={{ scale: [1, 1.3], opacity: [0.7, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' }}
                />
              )}
              {step.state === 'done' ? <Check aria-hidden /> : step.state === 'locked' ? <Lock aria-hidden /> : i + 1}
            </span>
            <span className={cn('px-1 text-caption font-extrabold', step.state === 'current' ? 'text-heading' : 'text-muted-foreground')}>
              {step.label}
              <span className="sr-only"> ({sr[step.state]})</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- LevelTrailMini ---------- */

export interface TrailLevel {
  state: 'done' | 'current' | 'upcoming';
  /** Stars earned on a done level, 0..3. */
  stars?: number;
  /** The accessible name ("Nivelul 2"); the stone shows its number. */
  label?: string;
}
export interface LevelTrailMiniProps extends React.HTMLAttributes<HTMLOListElement> {
  levels: TrailLevel[];
  /** A chest at the end of the trail. */
  chest?: ChestState | 'locked';
  tone?: Tone;
}

const TONE_RING: Record<Tone, string> = { brand: 'border-brand-300', green: 'border-green-300', blue: 'border-blue-300', gold: 'border-gold-200', purple: 'border-purple-200', streak: 'border-orange-300' };

/** A compact row of level stones: done (gold, with its stars), current (in a ring, bobbing), upcoming; a chest at the end. */
export function LevelTrailMini({ levels, chest, tone = 'brand', className, ...props }: LevelTrailMiniProps) {
  const reduce = useReducedMotionConfig();
  return (
    <ol data-slot="level-trail" className={cn('flex max-w-full items-start gap-1 overflow-x-auto px-2.5 pb-1 pt-3.5 [scrollbar-width:none]', className)} {...props}>
      {levels.map((level, i) => {
        const name = level.label ?? `Nivelul ${i + 1}`;
        const stars = Math.max(0, Math.min(3, level.stars ?? 0));
        const sr = level.state === 'done' ? `${name}: gata, ${stars} din 3 stele` : level.state === 'current' ? `${name}: acum` : `${name}: urmează`;
        return (
          <li key={i} className="relative flex items-start gap-1" aria-current={level.state === 'current' ? 'step' : undefined}>
            <div className="grid justify-items-center gap-1">
              <motion.span
                aria-hidden
                className={cn(
                  'relative mb-1 grid size-11 place-items-center rounded-full text-small font-black',
                  level.state === 'done' && 'bg-gold-500 text-gold-800 shadow-[0_4px_0_var(--color-gold-600)]',
                  level.state === 'current' && cn(TONE_FILL[tone], 'text-white shadow-[0_4px_0_rgb(0_0_0/0.2)]'),
                  level.state === 'upcoming' && 'bg-track text-muted-foreground shadow-[0_4px_0_var(--line-strong)]',
                )}
                animate={level.state === 'current' && !reduce ? { y: [0, -3, 0] } : { y: 0 }}
                transition={level.state === 'current' && !reduce ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' } : INSTANT}
              >
                {/* the ring circles the face and its 4 px foot: 7 px clear above, 11 below (7 + foot), 9 at the sides */}
                {level.state === 'current' && <span className={cn('absolute -inset-x-[9px] -bottom-[11px] -top-[7px] rounded-full border-[3px]', TONE_RING[tone])} />}
                {i + 1}
              </motion.span>
              <span aria-hidden className={cn('flex gap-px', level.state !== 'done' && 'invisible')}>
                {[0, 1, 2].map((s) => <StarIcon key={s} empty={s >= stars} className="size-3.5" />)}
              </span>
              <span className="sr-only">{sr}</span>
            </div>
            {(i < levels.length - 1 || chest) && (
              <span aria-hidden className={cn('mt-5 h-1 w-4 rounded-full sm:w-6', level.state === 'done' ? 'bg-gold-500' : 'bg-track')} />
            )}
          </li>
        );
      })}
      {chest && (
        <li className="relative grid justify-items-center">
          <ChestArt size={48} state={chest === 'locked' ? 'closed' : chest} muted={chest === 'locked'} className="-mt-1" />
          <span className="sr-only">{chest === 'locked' ? 'Cufăr: încă închis' : chest === 'open' ? 'Cufăr: deschis' : 'Cufăr: gata de deschis'}</span>
        </li>
      )}
    </ol>
  );
}
