import * as React from 'react';
import { Accordion as AccordionPrimitive } from 'radix-ui';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn';

/**
 * Accordion (D-125): questions that open in place (a parent's FAQ, a lesson's tips). `look="slab"` draws each item as
 * its own slab card with a gap; `look="plain"` is a divided list. `type="single"` (one open, collapsible) or
 * `type="multiple"`. The chevron sits in a round key and turns with a spring; the body slides open to its height.
 */
type AccordionLook = 'slab' | 'plain';
const LookContext = React.createContext<AccordionLook>('slab');

export type AccordionProps = React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Root> & { look?: AccordionLook };

export const Accordion = React.forwardRef<HTMLDivElement, AccordionProps>(function Accordion({ className, look = 'slab', ...props }, ref) {
  return (
    <LookContext.Provider value={look}>
      <AccordionPrimitive.Root ref={ref} data-slot="accordion" data-look={look}
        className={cn(look === 'slab' ? 'grid gap-3' : 'grid divide-y-2 divide-border', className)}
        {...(props as React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Root>)} />
    </LookContext.Provider>
  );
}) as React.ForwardRefExoticComponent<AccordionProps & React.RefAttributes<HTMLDivElement>>;

export const AccordionItem = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Item>>(function AccordionItem({ className, ...props }, ref) {
  const look = React.useContext(LookContext);
  return (
    <AccordionPrimitive.Item ref={ref} data-slot="accordion-item"
      className={cn(
        look === 'slab' && 'overflow-hidden rounded-2xl slab-border bg-card transition-colors duration-200 data-[state=open]:border-blue-300 dark:data-[state=open]:border-blue-700',
        className,
      )}
      {...props} />
  );
});

export interface AccordionTriggerProps extends React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Trigger> {
  /** An icon (or a small drawing) before the question. */
  icon?: React.ReactNode;
}

export const AccordionTrigger = React.forwardRef<HTMLButtonElement, AccordionTriggerProps>(function AccordionTrigger({ className, icon, children, ...props }, ref) {
  const look = React.useContext(LookContext);
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger ref={ref} data-slot="accordion-trigger"
        className={cn(
          'group flex min-h-14 flex-1 items-center gap-3 text-left text-body font-extrabold text-heading outline-none transition-colors',
          'focus-visible:outline-offset-[-3px] disabled:cursor-not-allowed disabled:text-disabled-foreground',
          look === 'slab' ? 'px-4 py-3 hover:bg-muted' : 'py-3 hover:text-link',
          '[&>svg]:size-6 [&>svg]:shrink-0',
          className,
        )}
        {...props}>
        {icon}
        <span className="flex-1">{children}</span>
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground transition-[rotate,background-color,color] duration-300 ease-spring group-hover:bg-track group-data-[state=open]:rotate-180 group-data-[state=open]:bg-info-soft group-data-[state=open]:text-info-text group-disabled:bg-disabled group-disabled:text-disabled-foreground">
          <ChevronDown className="size-5 stroke-[3]" />
        </span>
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
});

export const AccordionContent = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Content>>(function AccordionContent({ className, children, ...props }, ref) {
  const look = React.useContext(LookContext);
  return (
    <AccordionPrimitive.Content ref={ref} data-slot="accordion-content"
      className="overflow-hidden text-body text-foreground data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down" {...props}>
      <div className={cn(look === 'slab' ? 'px-4 pb-4 pt-1' : 'pb-4 pr-11', className)}>{children}</div>
    </AccordionPrimitive.Content>
  );
});
