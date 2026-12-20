import * as React from 'react';
import { Tooltip as TooltipPrimitive } from 'radix-ui';
import { cn } from '../../lib/cn';
import { floatingMotion } from './internal';

/**
 * Tooltip (D-125): a dark bubble with an arrow naming an icon-only control on hover or keyboard focus. Short (a few
 * words), never essential (the control also has its aria-label). Light theme: near-black bubble; dark theme: a raised
 * slate bubble so it still stands off the page. Each Tooltip carries its own provider; wrap a toolbar in
 * `TooltipProvider` to share the skip-delay between neighbours.
 */
const InProvider = React.createContext(false);

export function TooltipProvider({ delayDuration = 200, ...props }: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <InProvider.Provider value>
      <TooltipPrimitive.Provider delayDuration={delayDuration} {...props} />
    </InProvider.Provider>
  );
}

export function Tooltip(props: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  const inProvider = React.useContext(InProvider);
  const root = <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
  return inProvider ? root : <TooltipProvider>{root}</TooltipProvider>;
}
export const TooltipTrigger = TooltipPrimitive.Trigger;

const tooltipBubble = 'z-50 max-w-60 rounded-xl bg-grey-900 px-3 py-2 text-small font-bold text-white dark:bg-night-600';
const tipArrow: Record<'top' | 'bottom' | 'left' | 'right', string> = {
  top: 'left-1/2 top-full -translate-x-1/2',
  bottom: 'bottom-full left-1/2 -translate-x-1/2 rotate-180',
  left: 'left-full top-1/2 -translate-y-1/2 -rotate-90 -ml-[3.5px]',
  right: 'right-full top-1/2 -translate-y-1/2 rotate-90 -mr-[3.5px]',
};

/** The tooltip bubble drawn in place for previews (`side`: where it sits relative to its trigger). Not a live overlay. */
export function TooltipStatic({ side = 'top', className, children, ...props }: React.HTMLAttributes<HTMLDivElement> & { side?: 'top' | 'bottom' | 'left' | 'right' }) {
  return (
    <div role="tooltip" data-slot="tooltip-content" data-static="" data-side={side} className={cn(tooltipBubble, 'relative z-auto w-max', className)} {...props}>
      {children}
      <svg viewBox="0 0 14 7" width={14} height={7} aria-hidden className={cn('absolute block fill-grey-900 dark:fill-night-600', tipArrow[side])}>
        <path d="M0 0 L7 7 L14 0 Z" />
      </svg>
    </div>
  );
}

export interface TooltipContentProps extends React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content> {
  /** Portal to the body (default true); false renders in place. */
  portal?: boolean;
}

export const TooltipContent = React.forwardRef<HTMLDivElement, TooltipContentProps>(function TooltipContent(
  { className, sideOffset = 6, portal = true, children, ...props },
  ref,
) {
  const content = (
    <TooltipPrimitive.Content ref={ref} data-slot="tooltip-content" sideOffset={sideOffset}
      className={cn(tooltipBubble, floatingMotion, className)} {...props}>
      {children}
      <TooltipPrimitive.Arrow data-slot="floating-arrow" width={14} height={7} className="fill-grey-900 dark:fill-night-600" />
    </TooltipPrimitive.Content>
  );
  return portal ? <TooltipPrimitive.Portal>{content}</TooltipPrimitive.Portal> : content;
});
