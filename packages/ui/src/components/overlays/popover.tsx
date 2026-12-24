import * as React from 'react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { cn } from '../../lib/cn';
import { BackCloses, floatingMotion } from './internal';

/**
 * Popover (D-125): a small card anchored to a trigger, for a hint, a word's meaning or a quick setting. A 2 px hairline,
 * a matching arrow, a springy zoom from the trigger. `portal={false}` renders it in place (docs, previews).
 */
export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;
export const PopoverAnchor = PopoverPrimitive.Anchor;
export const PopoverClose = PopoverPrimitive.Close;

/** The floating card's look, shared with HoverCard. */
/** How far the arrow keeps from the card's edges: the card's corner radius (24 px), so it never sits on the curve. */
export const ARROW_CLEAR = 24;

/** (never wider than the screen less a small margin: a wider `w-*` from a caller still fits a 320 px phone, D-176) */
export const floatingCardClass = 'z-50 w-72 max-w-[calc(100vw-1rem)] rounded-2xl border-2 border-border bg-card p-4 text-small text-foreground outline-none';

/** An arrow that continues the card's hairline (it overlaps the border by 2 px so the two read as one shape). */
export function FloatingArrow({ as: Arrow, className }: { as: React.ElementType; className?: string }) {
  return (
    <Arrow asChild width={22} height={11}>
      <svg viewBox="0 0 22 11" data-slot="floating-arrow" className="-mt-[2px] block overflow-visible" aria-hidden>
        <path d="M0 0 L11 11 L22 0" className={cn('fill-card stroke-border', className)} strokeWidth={2} strokeLinejoin="round" />
      </svg>
    </Arrow>
  );
}

/** A static arrow for previews: points at the trigger from the card's edge (the card sits on `side` of the trigger). */
export function StaticArrow({ side, className }: { side: 'top' | 'bottom'; className?: string }) {
  return (
    <svg viewBox="0 0 22 11" width={22} height={11} aria-hidden
      className={cn('absolute left-6 block overflow-visible', side === 'bottom' ? '-top-[9px] rotate-180' : '-bottom-[9px]', className)}>
      <path d="M0 0 L11 11 L22 0" className="fill-card stroke-border" strokeWidth={2} strokeLinejoin="round" />
    </svg>
  );
}

/**
 * The popover's card drawn in place, for docs and previews. Not a live overlay: an always-open Radix layer would sit in
 * the page's layer stack and swallow Escape and outside clicks meant for real dialogs, selects and menus.
 */
export function PopoverStatic({ side = 'bottom', arrow = true, className, children, ...props }: React.HTMLAttributes<HTMLDivElement> & { side?: 'top' | 'bottom'; arrow?: boolean }) {
  return (
    <div data-slot="popover-content" data-static="" data-side={side} className={cn(floatingCardClass, 'relative z-auto', className)} {...props}>
      {children}
      {arrow && <StaticArrow side={side} />}
    </div>
  );
}

export interface PopoverContentProps extends React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content> {
  /** Draw the arrow (default true). */
  arrow?: boolean;
  /** The arrow's fill when the card's edge by the trigger is coloured (a band at its top), e.g. `fill-orange-500`. */
  arrowClassName?: string;
  /** Portal to the body (default true); false renders in place. */
  portal?: boolean;
}

export const PopoverContent = React.forwardRef<HTMLDivElement, PopoverContentProps>(function PopoverContent(
  { className, sideOffset = 8, arrowPadding = ARROW_CLEAR, arrow = true, arrowClassName, portal = true, children, ...props },
  ref,
) {
  const content = (
    <PopoverPrimitive.Content ref={ref} data-slot="popover-content" sideOffset={sideOffset} arrowPadding={arrowPadding}
      className={cn(floatingCardClass, floatingMotion, className)} {...props}>
      <BackCloses />
      {children}
      {arrow && <FloatingArrow as={PopoverPrimitive.Arrow} className={arrowClassName} />}
    </PopoverPrimitive.Content>
  );
  return portal ? <PopoverPrimitive.Portal>{content}</PopoverPrimitive.Portal> : content;
});
