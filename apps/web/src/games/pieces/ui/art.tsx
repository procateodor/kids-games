import type { CSSProperties } from 'react';
import { cn } from '@poiana/ui';
import { boxOf, pathOf } from '../engine/shapes';
import type { Hue, Shape } from '../engine/types';

/**
 * The game's art (original, D-203), drawn in code and flat as the cast and the icons are: a piece is one shape in
 * one colour with a darker lip under it, like the keys of the app; the hand that shows the way; the mark of a turn.
 * A piece's colours are fixed, like the cast's: pieces are things of the world, not parts of the page, and read on
 * the light card and the dark one alike.
 */

/** A hue's colours: the body, and the darker lip and edge. */
export const PAINT: Record<Hue, readonly [body: string, lip: string]> = {
  red: ['#FF4B4B', '#C11F1F'], orange: ['#FF9600', '#C26400'], yellow: ['#FFC800', '#CD7900'], green: ['#58CC02', '#3C8500'],
  blue: ['#1CB0F6', '#1482B8'], purple: ['#CE82FF', '#8A4FB3'], pink: ['#FF6FB5', '#C9408A'], brown: ['#C98A4B', '#8A5A2B'],
  cream: ['#FFF0CC', '#D4B878'], grey: ['#B7C0CC', '#7E8896'], teal: ['#2EC4A6', '#1B8C76'],
};

/** The lip under a piece, in pixels, for a piece drawn at `k` pixels a unit. */
export const lipOf = (k: number): number => Math.max(2, Math.min(5, Math.round(k * 0.1)));

/**
 * A piece: its shape at `k` pixels a unit, standing at `rot` quarter turns. The turn is the element's own (so it is
 * seen turning, always the same way: `rot` only grows); the lip is a shadow cast straight down whichever way the
 * piece stands.
 */
export function PieceArt({ shape, w, h, hue, k, rot, still = false, className, style }: { shape: Shape; w: number; h: number; hue: Hue; k: number; rot: number; still?: boolean; className?: string; style?: CSSProperties }) {
  const [body, lip] = PAINT[hue];
  // The element takes the room of the piece as it stands, and the drawing lies on its middle at its own full size: a
  // long piece standing upright is wider unturned than its room, and would be squeezed to it if it were laid out in it.
  const b = boxOf({ w, h, rot });
  return (
    <span aria-hidden data-art data-rot={((rot % 4) + 4) % 4} className={cn('pointer-events-none relative block shrink-0', className)} style={{ width: b.w * k, height: b.h * k, filter: `drop-shadow(0 ${lipOf(k)}px 0 ${lip})`, ...style }}>
      <svg viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`} width={w * k} height={h * k} className="absolute block max-w-none overflow-visible"
        style={{ left: ((b.w - w) * k) / 2, top: ((b.h - h) * k) / 2, transform: `rotate(${rot * 90}deg)`, transition: still ? undefined : 'transform 220ms cubic-bezier(0.34, 1.4, 0.64, 1)' }}>
        <path d={pathOf(shape, w, h)} fill={body} stroke={lip} strokeWidth={1.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

/** The hand that shows the way: a yellow glove, its finger up. */
export function Hand({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 40 48" aria-hidden data-hand style={style} className={cn('pointer-events-none block', className)}>
      <path d="M14 5a4 4 0 0 1 8 0v15l10 2.5c3 .8 5 3.5 4.6 6.6l-1.3 9.6A8 8 0 0 1 27.4 46H17a8 8 0 0 1-6.6-3.5L4 33c-1.5-2.2-.8-5 1.4-6.2 1.7-.9 3.8-.6 5.1.8L14 31Z" fill="#CD7900" transform="translate(0 2)" />
      <path d="M14 5a4 4 0 0 1 8 0v15l10 2.5c3 .8 5 3.5 4.6 6.6l-1.3 9.6A8 8 0 0 1 27.4 46H17a8 8 0 0 1-6.6-3.5L4 33c-1.5-2.2-.8-5 1.4-6.2 1.7-.9 3.8-.6 5.1.8L14 31Z" fill="#FFC800" />
    </svg>
  );
}

/** The mark of a quarter turn: a round arrow. */
export function TurnMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn('pointer-events-none block', className)}>
      <path d="M19 12a7 7 0 1 1-2.6-5.4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M13.2 3.4 18.6 6l-2.8 5.2Z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}
