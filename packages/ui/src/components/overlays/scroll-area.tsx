import * as React from 'react';
import { ScrollArea as ScrollAreaPrimitive } from 'radix-ui';
import { cn } from '../../lib/cn';

/**
 * ScrollArea (D-125): a scrolling box with our own chunky rounded scrollbar (shown whenever the content scrolls; `type` changes that) that
 * looks the same on every platform. The viewport is focusable so keyboards can scroll it. Vertical, horizontal or both.
 */
export interface ScrollAreaProps extends React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Root> {
  orientation?: 'vertical' | 'horizontal' | 'both';
  /** Accessible name for the focusable viewport. */
  label?: string;
  viewportClassName?: string;
}

export const ScrollArea = React.forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea(
  { className, viewportClassName, orientation = 'vertical', label, children, ...props },
  ref,
) {
  return (
    <ScrollAreaPrimitive.Root ref={ref} data-slot="scroll-area" type="auto" className={cn('relative overflow-hidden', className)} {...props}>
      <ScrollAreaPrimitive.Viewport data-slot="scroll-area-viewport" tabIndex={0} aria-label={label} role={label ? 'region' : undefined}
        className={cn('size-full rounded-[inherit] focus-visible:outline-offset-[-3px]', viewportClassName)}>
        {children}
      </ScrollAreaPrimitive.Viewport>
      {orientation !== 'horizontal' && <ScrollBar orientation="vertical" />}
      {orientation !== 'vertical' && <ScrollBar orientation="horizontal" />}
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
});

export const ScrollBar = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Scrollbar>>(function ScrollBar(
  { className, orientation = 'vertical', ...props },
  ref,
) {
  return (
    <ScrollAreaPrimitive.Scrollbar ref={ref} data-slot="scroll-area-scrollbar" orientation={orientation}
      className={cn('flex touch-none select-none p-0.5 transition-colors', orientation === 'vertical' ? 'h-full w-3' : 'h-3 flex-col', className)} {...props}>
      <ScrollAreaPrimitive.Thumb data-slot="scroll-area-thumb" className="relative flex-1 rounded-full bg-border-strong transition-colors hover:bg-subtle" />
    </ScrollAreaPrimitive.Scrollbar>
  );
});
