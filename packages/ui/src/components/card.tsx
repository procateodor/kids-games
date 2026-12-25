import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../lib/cn';

/**
 * Cards (D-125): a slab with a 2 px hairline and a 4 px foot (`slab`, the default), a flat panel (`flat`), or a tinted
 * panel in a status colour. `interactive` makes the whole card a pressable target.
 */
export const cardVariants = cva('rounded-2xl text-foreground', {
  variants: {
    variant: {
      slab: 'slab-border bg-card',
      flat: 'bg-muted',
      success: 'bg-success-soft text-success-text',
      danger: 'bg-danger-soft text-danger-text',
      info: 'bg-info-soft text-info-text',
      warning: 'bg-warning-soft text-warning-text',
      super: 'bg-super-soft text-super-text',
    },
    interactive: {
      true: 'cursor-pointer transition-[translate,border-color,background-color] duration-150 hover:bg-muted active:translate-y-0.5 active:border-b-2 active:mb-0.5 has-data-[pressed=true]:translate-y-0.5 has-data-[pressed=true]:border-b-2 has-data-[pressed=true]:mb-0.5',
      false: '',
    },
    padding: { none: '', sm: 'p-3', md: 'p-4', lg: 'p-6' },
  },
  defaultVariants: { variant: 'slab', interactive: false, padding: 'md' },
});

export interface CardProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardVariants> {}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(function Card({ className, variant, interactive, padding, ...props }, ref) {
  return <div ref={ref} data-slot="card" className={cn(cardVariants({ variant, interactive, padding }), className)} {...props} />;
});
export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="card-header" className={cn('mb-3 flex items-start justify-between gap-3', className)} {...props} />;
}
export function CardTitle({ className, children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 data-slot="card-title" className={cn('text-h3 font-extrabold text-heading', className)} {...props}>
      {children}
    </h3>
  );
}
export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p data-slot="card-description" className={cn('text-small text-muted-foreground', className)} {...props} />;
}
export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="card-footer" className={cn('mt-4 flex items-center gap-3', className)} {...props} />;
}
