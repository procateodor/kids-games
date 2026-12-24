import * as React from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { cn } from '../../lib/cn';
import { BoltIcon } from './art';
import { SPRING_POP, seeded } from './tones';

const COLOURS = ['bg-green-500', 'bg-blue-500', 'bg-gold-500', 'bg-purple-500', 'bg-pink-500', 'bg-orange-500', 'bg-red-500', 'bg-yellow-300'];

function Burst({ seed, count, spread }: { seed: number; count: number; spread: number }) {
  const pieces = React.useMemo(() => {
    const rnd = seeded(seed * 7919 + count);
    return Array.from({ length: count }, (_, i) => {
      const angle = -Math.PI / 2 + (rnd() - 0.5) * Math.PI * 1.3;
      const power = (0.55 + rnd() * 0.45) * spread;
      return {
        colour: COLOURS[i % COLOURS.length] ?? 'bg-gold-500',
        round: rnd() > 0.6,
        w: 6 + Math.round(rnd() * 5),
        h: 9 + Math.round(rnd() * 7),
        x: Math.cos(angle) * power,
        up: Math.sin(angle) * power,
        fall: spread * (0.45 + rnd() * 0.4),
        spin: (rnd() - 0.5) * 900,
        delay: rnd() * 0.08,
        duration: 1.2 + rnd() * 0.5,
      };
    });
  }, [seed, count, spread]);
  return (
    <>
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className={cn('absolute left-1/2 top-1/2', p.colour, p.round ? 'rounded-full' : 'rounded-[2px]')}
          style={{ width: p.w, height: p.round ? p.w : p.h, marginLeft: -p.w / 2, marginTop: -p.h / 2 }}
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 0.4 }}
          animate={{ x: [0, p.x * 0.8, p.x], y: [0, p.up, p.up + p.fall], rotate: p.spin, opacity: [1, 1, 0], scale: 1 }}
          transition={{ duration: p.duration, delay: p.delay, ease: ['easeOut', 'easeIn'], times: [0, 0.4, 1], scale: { duration: 0.2 } }}
        />
      ))}
    </>
  );
}

export interface ConfettiProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Bump this number to fire a burst (0 = nothing yet). */
  fire: number;
  /** Pieces per burst. */
  count?: number;
  /** How far the pieces fly, in px. */
  spread?: number;
}

/**
 * A light confetti burst from the middle of its (relative) parent: a few dozen flat pieces in the palette, thrown up and
 * falling away in ~1.5 s. Decorative (aria-hidden, pointer-events none). Under reduced motion it does not fire at all.
 */
export function Confetti({ fire, count = 32, spread = 180, className, ...props }: ConfettiProps) {
  const reduce = useReducedMotionConfig();
  if (reduce) return null;
  return (
    <div aria-hidden data-slot="confetti" className={cn('pointer-events-none absolute inset-0 z-30 overflow-visible', className)} {...props}>
      <AnimatePresence>{fire > 0 && <Burst key={fire} seed={fire} count={count} spread={spread} />}</AnimatePresence>
    </div>
  );
}

export interface XpBurstProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Bump this number to play the burst. */
  fire: number;
  /** The text after the bolt, e.g. "+10 XP". */
  children: React.ReactNode;
}

/**
 * A floating reward: a bolt and "+10 XP" pop with a spring, rise and fade. Centred in its (relative) parent; announced
 * politely to screen readers. Under reduced motion it fades in place.
 */
export function XpBurst({ fire, children, className, ...props }: XpBurstProps) {
  const reduce = useReducedMotionConfig();
  return (
    <div data-slot="xp-burst" className={cn('pointer-events-none absolute inset-0 z-30 grid place-items-center', className)} {...props}>
      <span className="sr-only" aria-live="polite">{fire > 0 ? children : null}</span>
      <AnimatePresence>
        {fire > 0 && (
          <motion.span
            key={fire}
            aria-hidden
            className="inline-flex items-center gap-1 rounded-full bg-card/90 px-3 py-1.5 text-h2 font-black text-gold-600 slab-border dark:text-gold-500"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4, y: 10 }}
            animate={reduce ? { opacity: [0, 1, 1, 0] } : { opacity: [0, 1, 1, 0], scale: 1, y: [10, 0, -20, -44] }}
            transition={reduce ? { duration: 1.4, times: [0, 0.15, 0.75, 1] } : { duration: 1.4, times: [0, 0.15, 0.7, 1], ease: 'easeOut', scale: SPRING_POP }}
          >
            <BoltIcon className="size-7" />
            {children}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
