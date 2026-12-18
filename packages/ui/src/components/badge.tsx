import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../lib/cn';

/** Badges (D-125): small rounded labels; solid for emphasis, soft for status, outline for neutral facts. */
export const badgeVariants = cva('inline-flex items-center gap-1 rounded-full font-extrabold uppercase tracking-[0.05em] [&_svg]:size-3.5', {
  variants: {
    variant: {
      primary: 'bg-brand-500 text-white',
      secondary: 'bg-blue-500 text-white',
      danger: 'bg-red-500 text-white',
      super: 'bg-purple-500 text-white',
      gold: 'bg-gold-500 text-gold-800',
      streak: 'bg-orange-500 text-white',
      success: 'bg-success-soft text-success-text',
      info: 'bg-info-soft text-info-text',
      warning: 'bg-warning-soft text-warning-text',
      'danger-soft': 'bg-danger-soft text-danger-text',
      'super-soft': 'bg-super-soft text-super-text',
      outline: 'border-2 border-border bg-card text-muted-foreground',
    },
    size: { sm: 'h-5 px-2 text-[0.6875rem]', md: 'h-6 px-2.5 text-caption', lg: 'h-8 px-3 text-small' },
  },
  defaultVariants: { variant: 'primary', size: 'md' },
});

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}
export function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant, size }), className)} {...props} />;
}
