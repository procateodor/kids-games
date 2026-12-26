import * as React from 'react';
import { Slot } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '../lib/cn';

/** The small sizes are 40 px tall and their foot is a shadow, which takes no tap: a finger's target reaches over the foot
 *  and a little past it (and past an icon key's sides), 44 px in all, with nothing changed to the eye. */
export const SMALL_TARGET = "relative after:absolute after:inset-x-0 after:top-0 after:-bottom-1.5 after:content-['']";

/**
 * The button (D-125): a chunky 3D key. Solid variants are `pressable` slabs (a face over a darker edge; pressed, the face
 * sinks onto the edge); `ghost` and `link` are flat. Disabled is flat grey and never moves. Icons go left or right of
 * the label (a play sign always filled and always before it), or alone (`size="icon*"`, with an `aria-label`). `loading` keeps the width and shows a spinner.
 */
export const buttonVariants = cva(
  'inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap font-extrabold uppercase tracking-[0.06em] [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_.lucide-play]:fill-current font-heading',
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
        ghost: 'bg-transparent text-link transition-colors hover:bg-muted active:scale-[0.97] data-[pressed=true]:bg-muted disabled:text-disabled-foreground disabled:hover:bg-transparent',
        link: 'h-auto bg-transparent p-0 normal-case tracking-normal text-link underline-offset-4 hover:underline disabled:text-disabled-foreground',
      },
      size: {
        // a label in capitals sits a little above the middle of its line (the room kept for descenders is empty), so
        // beside it an icon looked low: in the sizes that carry a label the icon is raised by the same amount (D-148)
        sm: `h-10 rounded-lg px-4 text-caption [&_svg]:size-4 [&_svg]:-translate-y-[0.055em] ${SMALL_TARGET}`,
        // under 19 rem (a phone with its text set twice as large) a label takes the lines it needs
        md: 'h-12 rounded-lg px-5 text-button max-[19rem]:h-auto max-[19rem]:px-3 max-[19rem]:min-h-12 max-[19rem]:shrink max-[19rem]:py-2 max-[19rem]:max-w-full max-[19rem]:flex-wrap max-[19rem]:gap-y-0 max-[19rem]:whitespace-normal [&_svg]:size-5 [&_svg]:-translate-y-[0.055em]',
        // (closer sides on the narrowest phones: „Open the hangar” ran off its card at 320 px)
        lg: 'h-14 rounded-xl px-7 text-body max-[359px]:px-3.5 max-[359px]:text-button max-[359px]:tracking-[0.03em] max-[19rem]:h-auto max-[19rem]:min-h-14 max-[19rem]:shrink max-[19rem]:px-3.5 max-[19rem]:py-2 max-[19rem]:max-w-full max-[19rem]:flex-wrap max-[19rem]:gap-y-0 max-[19rem]:whitespace-normal [&_svg]:size-6 [&_svg]:-translate-y-[0.055em]',
        'icon-sm': `size-10 rounded-lg p-0 [&_svg]:size-5 ${SMALL_TARGET} after:-inset-x-1`,
        icon: 'size-12 rounded-lg p-0 [&_svg]:size-6',
        'icon-lg': 'size-14 rounded-xl p-0 [&_svg]:size-7',
      },
      block: { true: 'w-full', false: '' },
    },
    // a link sits in text: no key height or padding, whatever the size
    compoundVariants: [{ variant: 'link', className: 'h-auto px-0 py-0 max-[359px]:px-0' }],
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
  /**
   * Busy: the button is disabled and announces itself busy. A spinner takes the leading icon's place; without one it
   * sits over the label (hidden, still holding its width), so the key never changes size.
   */
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, block, asChild = false, leading, trailing, loading = false, disabled, children, ...props },
  ref,
) {
  const shared = {
    'data-slot': 'button',
    className: cn(buttonVariants({ variant, size, block }), loading && 'relative', className),
    'aria-busy': loading || undefined,
  };
  if (asChild) {
    // the child (a link, say) takes the key's look; the icons stay on either side of its own content
    return (
      <Slot.Root ref={ref} {...shared} aria-disabled={disabled || loading ? true : undefined} {...props}>
        {leading}
        <Slot.Slottable>{children}</Slot.Slottable>
        {trailing}
      </Slot.Root>
    );
  }
  return (
    <button ref={ref} {...shared} disabled={disabled || loading} {...props}>
      {loading && !leading ? (
        <>
          <Loader2 className="absolute animate-spin" aria-hidden />
          <span className="invisible contents">{children}{trailing}</span>
        </>
      ) : (
        <>
          {loading ? <Loader2 className="animate-spin" aria-hidden /> : leading}
          {children}
          {trailing}
        </>
      )}
    </button>
  );
});
