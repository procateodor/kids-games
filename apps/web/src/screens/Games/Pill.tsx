import type { ReactNode } from 'react';
import { cn } from '@poiana/ui';

const TONE = {
  new: 'bg-success-soft text-success-text', known: 'bg-info-soft text-info-text',
  // (a number, not a word: in capitals „98.8k” stood as „98.8K” beside the same record on its card)
  record: 'bg-warning-soft text-warning-text normal-case',
};

/** A small rounded word on a game („Nou”). The library's Badge in looks; not the Badge itself, which the games load with parts of their own: shared with the hub it was cut from them, and the largest game went over its size. */
export const Pill = ({ tone, large, children }: { tone: keyof typeof TONE; large?: boolean; children: ReactNode }) => (
  <span className={cn('inline-flex items-center gap-1 rounded-full font-extrabold whitespace-nowrap uppercase tracking-[0.05em] [&_svg]:size-3.5', large ? 'h-8 px-3 text-small' : 'h-6 px-2.5 text-caption', TONE[tone])}>{children}</span>
);
