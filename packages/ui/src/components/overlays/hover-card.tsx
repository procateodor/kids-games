import * as React from 'react';
import { HoverCard as HoverCardPrimitive } from 'radix-ui';
import { cn } from '../../lib/cn';
import { floatingMotion } from './internal';
import { ARROW_CLEAR, FloatingArrow, floatingCardClass, PopoverStatic } from './popover';

/**
 * HoverCard (D-125): a preview card on hover or focus of a link (a friend's profile, a badge's story), for mouse and
 * keyboard users; never the only way to reach the information. `portal={false}` renders it in place.
 */
export const HoverCard = HoverCardPrimitive.Root;
export const HoverCardTrigger = HoverCardPrimitive.Trigger;

/** The hover card drawn in place for previews (see PopoverStatic: not a live overlay). */
export function HoverCardStatic({ className, ...props }: React.ComponentProps<typeof PopoverStatic>) {
  return <PopoverStatic data-slot="hover-card-content" className={cn('w-80', className)} {...props} />;
}

export interface HoverCardContentProps extends React.ComponentPropsWithoutRef<typeof HoverCardPrimitive.Content> {
  arrow?: boolean;
  portal?: boolean;
}

export const HoverCardContent = React.forwardRef<HTMLDivElement, HoverCardContentProps>(function HoverCardContent(
  { className, sideOffset = 8, arrowPadding = ARROW_CLEAR, arrow = true, portal = true, children, ...props },
  ref,
) {
  const content = (
    <HoverCardPrimitive.Content ref={ref} data-slot="hover-card-content" sideOffset={sideOffset} arrowPadding={arrowPadding}
      className={cn(floatingCardClass, floatingMotion, 'w-80', className)} {...props}>
      {children}
      {arrow && <FloatingArrow as={HoverCardPrimitive.Arrow} />}
    </HoverCardPrimitive.Content>
  );
  return portal ? <HoverCardPrimitive.Portal>{content}</HoverCardPrimitive.Portal> : content;
});
