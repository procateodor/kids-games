import * as React from 'react';
import { Collapsible as CollapsiblePrimitive } from 'radix-ui';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';

/**
 * Collapsible (D-125): one section that shows and hides (more details, "show all levels"). Bring your own trigger, or
 * use `CollapsibleChevron` inside it for the turning arrow. The body slides open to its height.
 */
export const Collapsible = CollapsiblePrimitive.Root;
export const CollapsibleTrigger = CollapsiblePrimitive.Trigger;

export const CollapsibleContent = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof CollapsiblePrimitive.Content>>(function CollapsibleContent({ className, ...props }, ref) {
  return (
    <CollapsiblePrimitive.Content ref={ref} data-slot="collapsible-content"
      className={cn('overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down', className)} {...props} />
  );
});

/** The arrow that turns when its collapsible opens (place it inside a trigger that has the `group` class). */
export function CollapsibleChevron({ className }: { className?: string }) {
  return <ChevronDown aria-hidden className={cn('size-5 shrink-0 stroke-[3] transition-[rotate] duration-300 ease-spring group-data-[state=open]:rotate-180', className)} />;
}
