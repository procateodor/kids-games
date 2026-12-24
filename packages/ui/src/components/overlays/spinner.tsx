import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { motion, useReducedMotionConfig } from 'motion/react';
import { cn } from '../../lib/cn';

/**
 * Spinner (D-125): something is working. `ring` is a thick rounded arc turning over a faint track; `dots` are three
 * bouncing dots (for a character "thinking", a chat-like wait). Sizes sm–xl; tones follow the text colour or a palette
 * colour. It announces its label once (role status); under reduced motion it stops still.
 */
export const spinnerVariants = cva('inline-grid shrink-0 place-items-center', {
  variants: {
    size: { sm: 'size-4', md: 'size-6', lg: 'size-10', xl: 'size-14' },
    tone: {
      current: 'text-current',
      primary: 'text-brand-500',
      secondary: 'text-blue-500',
      super: 'text-purple-500',
      gold: 'text-gold-500',
      muted: 'text-subtle',
      white: 'text-white',
    },
  },
  defaultVariants: { size: 'md', tone: 'secondary' },
});

export interface SpinnerProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'>, VariantProps<typeof spinnerVariants> {
  kind?: 'ring' | 'dots';
  /** Spoken label (default "Se încarcă"). */
  label?: string;
}

/** Dots read wider than a ring of the same size: three dots need room to be seen. */
const DOTS_WIDTH = { sm: 'w-6', md: 'w-10', lg: 'w-14', xl: 'w-20' } as const;

export function Spinner({ kind = 'ring', size, tone, label = 'Se încarcă', className, ...props }: SpinnerProps) {
  const reduce = useReducedMotionConfig();
  return (
    <span role="status" data-slot="spinner" data-kind={kind} className={cn(spinnerVariants({ size, tone }), kind === 'dots' && cn('aspect-[2/1] h-auto', DOTS_WIDTH[size ?? 'md']), className)} {...props}>
      {kind === 'ring' ? (
        <svg viewBox="0 0 24 24" fill="none" className="size-full animate-spin [animation-duration:800ms]" aria-hidden>
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity={tone === 'white' ? 0.4 : 0.2} strokeWidth="4" />
          <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        </svg>
      ) : (
        <span aria-hidden className="flex size-full items-center justify-between">
          {[0, 1, 2].map((i) => (
            <motion.span key={i} className="block aspect-square w-[26%] rounded-full bg-current"
              animate={reduce ? { opacity: 1 } : { y: ['0%', '-70%', '0%'], opacity: [0.65, 1, 0.65] }}
              transition={reduce ? undefined : { duration: 0.9, repeat: Infinity, ease: 'easeInOut', delay: i * 0.15 }} />
          ))}
        </span>
      )}
      <span className="sr-only">{label}</span>
    </span>
  );
}
