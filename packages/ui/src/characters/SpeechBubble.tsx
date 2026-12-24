import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { motion, useReducedMotionConfig, type HTMLMotionProps } from 'motion/react';
import { cn } from '../lib/cn';
import { Character, type CharacterProps } from './Character';

/**
 * A speech bubble (D-125): what a character says. A card with a 2 px hairline and a tail pointing at the speaker
 * (`tail`: left, right, top, bottom or none), three sizes, tinted tones, and a `typing` state with three bouncing dots.
 * Pops in with a spring (still under reduced motion).
 */
export const speechBubbleVariants = cva('relative w-fit max-w-full rounded-2xl border-2 text-foreground', {
  variants: {
    size: {
      sm: 'px-3 py-2 text-small font-bold',
      md: 'px-4 py-3 text-body font-bold',
      lg: 'px-5 py-4 text-h3 font-extrabold',
    },
    tone: {
      default: 'border-border bg-card [--bubble-bg:var(--card)] [--bubble-line:var(--border)]',
      info: 'border-transparent bg-info-soft text-info-text [--bubble-bg:var(--info-soft)] [--bubble-line:transparent]',
      success: 'border-transparent bg-success-soft text-success-text [--bubble-bg:var(--success-soft)] [--bubble-line:transparent]',
      super: 'border-transparent bg-super-soft text-super-text [--bubble-bg:var(--super-soft)] [--bubble-line:transparent]',
    },
  },
  defaultVariants: { size: 'md', tone: 'default' },
});

export type BubbleTail = 'left' | 'right' | 'top' | 'bottom' | 'none';

export interface SpeechBubbleProps extends Omit<HTMLMotionProps<'div'>, 'children'>, VariantProps<typeof speechBubbleVariants> {
  /** Which side the tail sticks out of (it points at the speaker). */
  tail?: BubbleTail;
  /** Where along that side: near the start, the middle, or the end. */
  tailAlign?: 'start' | 'center' | 'end';
  /** The speaker is still writing: three bouncing dots instead of the text. */
  typing?: boolean;
  /** What a screen reader hears while typing. */
  typingLabel?: string;
  children?: React.ReactNode;
}

/** The tail: a small triangle in the bubble's paint, with the hairline on its two outer sides; it overlaps the border so the seam disappears. */
function Tail({ side, align }: { side: Exclude<BubbleTail, 'none'>; align: 'start' | 'center' | 'end' }) {
  const vertical = side === 'top' || side === 'bottom';
  const along = align === 'start' ? (vertical ? 'left-5' : 'top-4') : align === 'end' ? (vertical ? 'right-5' : 'bottom-4') : vertical ? 'left-1/2 -translate-x-1/2' : 'top-1/2 -translate-y-1/2';
  const place = { top: '-top-[12px]', bottom: '-bottom-[12px]', left: '-left-[12px]', right: '-right-[12px]' }[side];
  // the base covers the bubble's 2 px border band (the drawing's first or last 2 units), the point sits 10 px out
  const d = {
    bottom: { box: '0 0 18 14', w: 18, h: 14, fill: 'M1 0 H17 L9 11 Z', line: 'M0 1 L9 12 L18 1' },
    top: { box: '0 0 18 14', w: 18, h: 14, fill: 'M1 14 H17 L9 3 Z', line: 'M0 13 L9 2 L18 13' },
    left: { box: '0 0 14 18', w: 14, h: 18, fill: 'M14 1 V17 L3 9 Z', line: 'M13 0 L2 9 L13 18' },
    right: { box: '0 0 14 18', w: 14, h: 18, fill: 'M0 1 V17 L11 9 Z', line: 'M1 0 L12 9 L1 18' },
  }[side];
  return (
    <svg aria-hidden viewBox={d.box} width={d.w} height={d.h} className={cn('pointer-events-none absolute overflow-visible', place, along)}>
      <path d={d.fill} fill="var(--bubble-bg)" />
      <path d={d.line} fill="none" stroke="var(--bubble-line)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** Three dots bouncing in turn: someone is writing. */
export function TypingDots({ label = 'Scrie…', className }: { label?: string; className?: string }) {
  const reduced = useReducedMotionConfig();
  return (
    <span role="status" className={cn('inline-flex h-[1.5em] items-center gap-1.5 px-1', className)}>
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          aria-hidden
          className="size-2 rounded-full bg-current opacity-60"
          animate={reduced ? { opacity: 0.6 } : { y: [0, -5, 0, 0], opacity: [0.45, 1, 0.45, 0.45] }}
          transition={reduced ? { duration: 0 } : { duration: 1, times: [0, 0.25, 0.5, 1], repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
        />
      ))}
      <span className="sr-only">{label}</span>
    </span>
  );
}

const ORIGIN: Record<BubbleTail, string> = { left: '0% 50%', right: '100% 50%', top: '50% 0%', bottom: '50% 100%', none: '50% 50%' };

export const SpeechBubble = React.forwardRef<HTMLDivElement, SpeechBubbleProps>(function SpeechBubble(
  { tail = 'bottom', tailAlign = 'center', typing = false, typingLabel, size, tone, className, style, children, ...props },
  ref,
) {
  const reduced = useReducedMotionConfig();
  return (
    <motion.div
      ref={ref}
      data-slot="speech-bubble"
      data-tail={tail}
      className={cn(speechBubbleVariants({ size, tone }), className)}
      style={{ transformOrigin: ORIGIN[tail], ...style }}
      initial={reduced ? false : { scale: 0.85, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 420, damping: 24 }}
      {...props}
    >
      {tail !== 'none' && <Tail side={tail} align={tailAlign} />}
      {typing ? <TypingDots label={typingLabel} /> : children}
    </motion.div>
  );
});

export interface CharacterWithBubbleProps extends Omit<CharacterProps, 'children' | 'className' | 'style'> {
  /** What the character says. */
  children?: React.ReactNode;
  /** Where the bubble sits relative to the character. */
  side?: 'right' | 'left' | 'top';
  typing?: boolean;
  typingLabel?: string;
  bubbleSize?: SpeechBubbleProps['size'];
  tone?: SpeechBubbleProps['tone'];
  className?: string;
  bubbleClassName?: string;
}

/**
 * A character with a speech bubble beside or above it, the tail pointing at their face. On the left side the
 * character turns to face the bubble. Talks by default; thinks while `typing`.
 */
export function CharacterWithBubble({
  children, side = 'right', typing = false, typingLabel, bubbleSize, tone, className, bubbleClassName, pose, size = 120, flip, ...character
}: CharacterWithBubbleProps) {
  const tail: BubbleTail = side === 'right' ? 'left' : side === 'left' ? 'right' : 'bottom';
  return (
    <div
      data-slot="character-with-bubble"
      className={cn(
        'flex gap-3',
        side === 'right' && 'flex-row items-start',
        side === 'left' && 'flex-row-reverse items-start',
        side === 'top' && 'flex-col-reverse items-center',
        className,
      )}
    >
      <Character size={size} pose={pose ?? (typing ? 'think' : 'talk')} flip={flip ?? side === 'left'} {...character} />
      <SpeechBubble
        tail={tail}
        tailAlign={side === 'top' ? 'center' : 'start'}
        typing={typing}
        typingLabel={typingLabel}
        size={bubbleSize}
        tone={tone}
        className={cn(side !== 'top' && 'mt-[8%]', side === 'top' && 'mb-1', bubbleClassName)}
      >
        {children}
      </SpeechBubble>
    </div>
  );
}
