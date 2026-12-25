import * as React from 'react';
import { AnimatePresence, motion, useAnimate, useReducedMotionConfig } from 'motion/react';
import { cn } from '../../lib/cn';
import { INSTANT, SPRING_SOFT, TONE_FILL, TONE_STROKE, type Tone } from './tones';

const TRACK = { sm: 'h-2.5', md: 'h-4', lg: 'h-6' } as const;
/** The least of the fill that shows once there is any: a round dot, as wide as the bar is high. */
const MIN_FILL = { sm: '0.625rem', md: '1rem', lg: '1.5rem' } as const;
/** The shine along the fill's top: where it runs, and the same way back out to the whole bar's width. */
const GLOSS = { sm: ['inset-x-1.5 top-[2px] h-[2px]', '-inset-x-1.5', 'inset-x-1.5'], md: ['inset-x-2 top-[3px] h-[4px]', '-inset-x-2', 'inset-x-2'], lg: ['inset-x-3 top-[5px] h-[5px]', '-inset-x-3', 'inset-x-3'] } as const;
const GAP = { sm: 'gap-1', md: 'gap-1.5', lg: 'gap-2' } as const;

export interface ProgressBarProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** How far along: 0..max (with `segments`, the number of segments filled; fractions fill part of one). */
  value: number;
  /** The end; defaults to 100, or to `segments`. */
  max?: number;
  tone?: Tone;
  size?: keyof typeof TRACK;
  /** Split the bar into N segments (steps of a quest, questions of a lesson). */
  segments?: number;
  /** A label above, left. */
  label?: React.ReactNode;
  /** The value above, right; `true` writes "value / max". */
  valueLabel?: React.ReactNode | true;
  /** Write the value inside the track instead (size lg). */
  valueInside?: boolean;
  /** When the bar fills, it turns gold with a flash and a shine (default on). */
  celebrate?: boolean;
}

/** `SPRING_SOFT` as a curve. */
const SLIDE = 'transform 450ms cubic-bezier(0.234, 0.128, 0.216, 0.996)';

/**
 * The fill is as long as the bar and slides in from its left end, cut there by the bar's round end; its own right end is
 * round. (It grew by its width, which laid the page out again on every frame of the way.)
 */
function Fill({ fraction, tone, size, reduce }: { fraction: number; tone: Tone; size: keyof typeof TRACK; reduce: boolean }) {
  const slide = {
    transform: fraction > 0 ? `translateX(calc(-100% + max(${fraction * 100}%, ${MIN_FILL[size]})))` : 'translateX(calc(-100% - 2px))', // (clear of the edge, where a part of a pixel would show)
    transition: reduce ? 'none' : SLIDE,
  };
  const [line, out, back] = GLOSS[size];
  return (
    <>
      <div className="absolute inset-0" style={slide}>
        <div data-slot="progress-fill" className={cn('h-full rounded-full transition-colors duration-300', TONE_FILL[tone])} />
      </div>
      {fraction > 0 && (
        <span className={cn('absolute overflow-hidden rounded-full', line)}>
          <span className={cn('absolute inset-y-0', out)} style={slide}><span className={cn('absolute inset-y-0 rounded-full bg-white/35', back)} /></span>
        </span>
      )}
    </>
  );
}

/**
 * The progress bar: a rounded track with a glossy fill that springs to its value; solid or in segments, five tones,
 * three sizes, an optional label and value. When it fills it flashes gold (once, on the change; still under reduced motion).
 */
export const ProgressBar = React.forwardRef<HTMLDivElement, ProgressBarProps>(function ProgressBar(
  { value, max: maxProp, tone = 'brand', size = 'md', segments, label, valueLabel, valueInside = false, celebrate = true, className, 'aria-label': ariaLabel, ...props },
  ref,
) {
  const reduce = !!useReducedMotionConfig();
  const max = maxProp ?? segments ?? 100;
  const clamped = Math.min(max, Math.max(0, value));
  const complete = max > 0 && clamped >= max;
  const shownTone: Tone = complete && celebrate ? 'gold' : tone;
  const labelId = React.useId();

  const wasComplete = React.useRef(complete);
  const [flash, setFlash] = React.useState(0);
  React.useEffect(() => {
    if (complete && !wasComplete.current && celebrate && !reduce) setFlash((f) => f + 1);
    wasComplete.current = complete;
  }, [complete, celebrate, reduce]);
  const [track, animateTrack] = useAnimate<HTMLDivElement>();
  React.useEffect(() => {
    if (flash) void animateTrack(track.current, { scale: [1, 1.04, 1] }, { duration: 0.45, delay: 0.25, ease: 'easeOut' });
  }, [flash, animateTrack, track]);

  const text = valueLabel === true ? `${Math.round(clamped * 10) / 10} / ${max}` : valueLabel;
  const inside = valueInside && size === 'lg' && text != null;

  return (
    // one column that may be narrower than its label: a long label then truncates or wraps instead of widening the bar (D-153)
    <div ref={ref} data-slot="progress-bar" className={cn('grid w-full grid-cols-[minmax(0,1fr)] gap-1.5', className)} {...props}>
      {(label != null || (text != null && !inside)) && (
        <div className="flex items-baseline justify-between gap-3 text-small font-extrabold">
          {label != null && <span id={labelId} className="min-w-0 text-heading">{label}</span>}
          {text != null && !inside && <span className="ml-auto shrink-0 whitespace-nowrap tabular-nums text-muted-foreground">{text}</span>}
        </div>
      )}
      <div
        ref={track}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={clamped}
        aria-valuetext={typeof text === 'string' ? text : undefined}
        aria-labelledby={label != null && !ariaLabel ? labelId : undefined}
        aria-label={ariaLabel}
        className={cn('relative flex w-full', segments ? GAP[size] : 'overflow-hidden rounded-full bg-track', TRACK[size])}
      >
        {segments ? (
          Array.from({ length: segments }, (_, i) => (
            <div key={i} className="relative h-full flex-1 overflow-hidden rounded-full bg-track">
              <Fill fraction={Math.min(1, Math.max(0, clamped - i))} tone={shownTone} size={size} reduce={reduce} />
            </div>
          ))
        ) : (
          <Fill fraction={max > 0 ? clamped / max : 0} tone={shownTone} size={size} reduce={reduce} />
        )}
        <AnimatePresence>
          {flash > 0 && (
            <motion.span
              key={flash}
              aria-hidden
              className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.5, delay: 0.9 }}
            >
              <motion.span className="absolute inset-0 rounded-full bg-white" initial={{ opacity: 0.75 }} animate={{ opacity: 0 }} transition={{ duration: 0.45 }} />
              <motion.span
                className="absolute inset-y-0 w-1/3 bg-linear-to-r from-transparent via-white/80 to-transparent"
                initial={{ x: '-120%' }}
                animate={{ x: '330%' }}
                transition={{ duration: 0.85, delay: 0.1, ease: 'easeInOut' }}
              />
            </motion.span>
          )}
        </AnimatePresence>
        {inside && (
          // the value sits on a small dark chip so it reads on any fill (gold included) and on the empty track
          <span className="absolute inset-0 grid place-items-center">
            <span className="rounded-full bg-night-950/55 px-2 text-caption font-black leading-[1.35] tabular-nums text-white">{text}</span>
          </span>
        )}
      </div>
    </div>
  );
});

const RING = {
  sm: { box: 44, stroke: 5, text: 'text-caption [&_svg]:size-4' },
  md: { box: 64, stroke: 7, text: 'text-small [&_svg]:size-6' },
  lg: { box: 88, stroke: 9, text: 'text-h2 [&_svg]:size-8' },
  xl: { box: 120, stroke: 11, text: 'text-h1 [&_svg]:size-11' },
} as const;

export interface ProgressRingProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  tone?: Tone;
  size?: keyof typeof RING;
  /** A full ring turns gold (default on). */
  celebrate?: boolean;
}

/** A circular progress ring with an icon or a number in the middle (`children`); the arc springs to its value. */
export const ProgressRing = React.forwardRef<HTMLDivElement, ProgressRingProps>(function ProgressRing(
  { value, max = 100, tone = 'brand', size = 'md', celebrate = true, className, children, ...props },
  ref,
) {
  const reduce = useReducedMotionConfig();
  const { box, stroke, text } = RING[size];
  const r = (box - stroke) / 2;
  const fraction = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const shown: Tone = fraction >= 1 && celebrate ? 'gold' : tone;
  return (
    <div
      ref={ref}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(max, Math.max(0, value))}
      data-slot="progress-ring"
      className={cn('relative inline-grid shrink-0 place-items-center font-black text-heading', text, className)}
      style={{ width: box, height: box }}
      {...props}
    >
      {/* size-full! beats the ring's `[&_svg]:size-*` (meant for the icon inside) */}
      <svg viewBox={`0 0 ${box} ${box}`} className="absolute inset-0 size-full! -rotate-90" aria-hidden>
        <circle cx={box / 2} cy={box / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-track" />
        <motion.circle
          cx={box / 2}
          cy={box / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          className={cn('transition-[stroke] duration-300', TONE_STROKE[shown])}
          initial={false}
          animate={{ pathLength: fraction, opacity: fraction > 0 ? 1 : 0 }}
          transition={reduce ? INSTANT : SPRING_SOFT}
        />
      </svg>
      <span className="relative grid place-items-center tabular-nums leading-none">{children}</span>
    </div>
  );
});
