import * as React from 'react';
import { Slot } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '../lib/cn';

/**
 * The button (D-125): a chunky 3D key. Solid variants are `pressable` slabs (a face over a darker edge; pressed, the face
 * sinks onto the edge); `ghost` and `link` are flat. Disabled is flat grey and never moves. Icons go left or right of
 * the label, or alone (`size="icon*"`, with an `aria-label`). `loading` keeps the width and shows a spinner.
 */
export const buttonVariants = cva(
  'inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap font-extrabold uppercase tracking-[0.06em] outline-none [&_svg]:pointer-events-none [&_svg]:shrink-0 font-heading',
  {
    variants: {
      variant: {
        primary: 'pressable face-primary',
        secondary: 'pressable face-secondary',
        danger: 'pressable face-danger',
        super: 'pressable face-super',
        gold: 'pressable face-gold',
        streak: 'pressable face-streak',
        neutral: 'pressable face-neutral border-2 border-(--neutral-edge)',
        quiet: 'pressable face-quiet border-2 border-(--neutral-edge)',
        ghost: 'bg-transparent text-link transition-colors hover:bg-muted active:scale-[0.97] disabled:text-disabled-foreground disabled:hover:bg-transparent',
        link: 'h-auto bg-transparent p-0 normal-case tracking-normal text-link underline-offset-4 hover:underline disabled:text-disabled-foreground',
      },
      size: {
        sm: 'h-10 rounded-lg px-4 text-caption [&_svg]:size-4',
        md: 'h-12 rounded-lg px-5 text-button [&_svg]:size-5',
        lg: 'h-14 rounded-xl px-7 text-body [&_svg]:size-6',
        'icon-sm': 'size-10 rounded-lg p-0 [&_svg]:size-5',
        icon: 'size-12 rounded-lg p-0 [&_svg]:size-6',
        'icon-lg': 'size-14 rounded-xl p-0 [&_svg]:size-7',
      },
      block: { true: 'w-full', false: '' },
    },
    // a link sits in text: no key height or padding, whatever the size
    compoundVariants: [{ variant: 'link', className: 'h-auto px-0 py-0' }],
    defaultVariants: { variant: 'primary', size: 'md', block: false },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  /** Render the child element (a link, say) with the button's look (Radix Slot). */
  asChild?: boolean;
  /** An icon before the label. */
  leading?: React.ReactNode;
  /** An icon after the label. */
  trailing?: React.ReactNode;
  /** Busy: a spinner replaces the leading icon; the button is disabled and announces itself busy. */
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, block, asChild = false, leading, trailing, loading = false, disabled, children, ...props },
  ref,
) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      ref={ref}
      data-slot="button"
      className={cn(buttonVariants({ variant, size, block }), className)}
      disabled={asChild ? undefined : disabled || loading}
      aria-disabled={asChild && (disabled || loading) ? true : undefined}
      aria-busy={loading || undefined}
      {...props}
    >
      {asChild ? children : (
        <>
          {loading ? <Loader2 className="animate-spin" aria-hidden /> : leading}
          {children}
          {trailing}
        </>
      )}
    </Comp>
  );
});
