import type { ReactNode } from 'react';
import { cn } from '@poiana/ui';

/*
 * What the small pictures „what you do, and what comes” share in every game that has them: the one arrow between two of
 * them, painted into a picture or standing between two, in the ink of the page's words (so right in the dark and in high
 * contrast), and the name over them.
 */
const WAY = 'M-5.5 0H5.5M1-4.6 5.6 0 1 4.6';

/** The arrow, painted with its middle on (`x`, `y`). */
export function drawThen(g: CanvasRenderingContext2D, x: number, y: number): void {
  g.save();
  g.translate(x, y);
  g.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--foreground');
  g.lineWidth = 3;
  g.lineCap = g.lineJoin = 'round';
  g.stroke(new Path2D(WAY));
  g.restore();
}

/** The arrow between two pictures that stand apart. */
export const Then = () => (
  <svg viewBox="-8 -7 16 14" aria-hidden fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-4 shrink-0 text-foreground"><path d={WAY} /></svg>
);

/** What the pictures are about, in a word or two over them. */
export const HowTitle = ({ className, children }: { className?: string; children: ReactNode }) => (
  <h3 className={cn('text-caption font-extrabold tracking-[0.06em] text-muted-foreground uppercase', className)}>{children}</h3>
);
