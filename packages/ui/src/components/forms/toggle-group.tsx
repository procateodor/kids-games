import * as React from 'react';
import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { motion, useReducedMotionConfig } from 'motion/react';
import { cn } from '../../lib/cn';
import { SMALL_TARGET } from '../button';
import { useFieldControl } from './field';
import { useControllable } from './utils';

/* ------------------------------------------------------------------ SegmentedControl */

interface SegmentedContextValue { value: string; layoutId: string; size: 'sm' | 'md' | 'lg' }
const SegmentedContext = React.createContext<SegmentedContextValue | null>(null);

export interface SegmentedControlProps extends Omit<React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root>, 'type' | 'value' | 'defaultValue' | 'onValueChange'> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  size?: 'sm' | 'md' | 'lg';
  /** Stretch across the container; the segments share the width. */
  block?: boolean;
}

/**
 * A segmented control (D-125): two to five options in one sunken track; the chosen one is a raised slab that slides
 * across with a spring. Exactly one is always chosen (clicking it again does nothing). Arrow keys move between them.
 */
export const SegmentedControl = React.forwardRef<HTMLDivElement, SegmentedControlProps>(function SegmentedControl(
  { className, value: valueProp, defaultValue = '', onValueChange, size = 'md', block = false, disabled, children, 'aria-labelledby': labelledBy, 'aria-describedby': describedBy, ...props },
  ref,
) {
  const field = useFieldControl({ disabled, 'aria-labelledby': labelledBy, 'aria-describedby': describedBy }, { labelledBy: true });
  const [value, setValue] = useControllable(valueProp, defaultValue, onValueChange);
  const layoutId = React.useId();
  return (
    <SegmentedContext.Provider value={{ value, layoutId, size }}>
      <ToggleGroupPrimitive.Root
        ref={ref}
        type="single"
        data-slot="segmented-control"
        value={value}
        onValueChange={(v) => v && setValue(v)}
        disabled={field.disabled}
        aria-labelledby={field['aria-labelledby']}
        aria-describedby={field['aria-describedby']}
        className={cn(
          // a sunken track: hairline border, a soft top groove, 4 px between the border and the segments;
          // radii are concentric (the segment's `md` radius + 4 px gap + 2 px border), in every theme, so it never turns into a pill
          'items-stretch gap-1 rounded-[calc(var(--radius-md)+6px)] border-2 border-border bg-muted p-1 shadow-[inset_0_2px_0_rgb(0_0_0/0.05)]',
          'data-[disabled]:bg-disabled/60',
          block ? 'flex w-full' : 'inline-flex',
          className,
        )}
        {...props}
      >
        {children}
      </ToggleGroupPrimitive.Root>
    </SegmentedContext.Provider>
  );
});

export interface SegmentedControlItemProps extends React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item> {
  /** An icon before the text (or alone, with an `aria-label`). */
  icon?: React.ReactNode;
}

/** One segment of a SegmentedControl. */
export const SegmentedControlItem = React.forwardRef<HTMLButtonElement, SegmentedControlItemProps>(function SegmentedControlItem(
  { className, icon, children, value, ...props },
  ref,
) {
  const ctx = React.useContext(SegmentedContext);
  const reduce = useReducedMotionConfig();
  const active = ctx?.value === value;
  const size = ctx?.size ?? 'md';
  return (
    <ToggleGroupPrimitive.Item
      ref={ref}
      value={value}
      data-slot="segmented-control-item"
      className={cn(
        // pb-1 keeps the label centred on the chosen slab's face (above its 4 px foot)
        'relative isolate inline-flex flex-1 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-md pb-1 pt-0.5 font-extrabold text-muted-foreground transition-[color,background-color] duration-150',
        // the tap target reaches the track's edges (6 px above and below the item), so the small size is still 44 px tall, and
        // half the gap to the next segment, so a tap between two is never lost and „RO” is 44 px wide
        'after:absolute after:-inset-x-0.5 after:-inset-y-1.5',
        // (over the chosen one, whose slab slides out from under them: coming from a later segment it hid the name it left)
        'data-[state=off]:z-1',
        // (a finger has no hover: the segment under it answers as it comes down, not only once it is chosen)
        'hover:text-foreground hover:not-data-[state=on]:bg-card/50 active:not-disabled:not-data-[state=on]:bg-card active:not-disabled:not-data-[state=on]:text-foreground data-[state=on]:text-info-text',
        'disabled:cursor-not-allowed disabled:text-disabled-foreground disabled:data-[state=on]:text-disabled-foreground disabled:hover:bg-transparent',
        // the track (2 px border, 4 px padding) comes to the control height of its size (D-127)
        size === 'sm' && 'h-[calc(var(--control-sm)-12px)] px-3 text-caption [&_svg]:size-4',
        size === 'md' && 'h-[calc(var(--control-md)-12px)] px-4 text-small [&_svg]:size-5',
        size === 'lg' && 'h-[calc(var(--control-lg)-12px)] px-5 text-body [&_svg]:size-6',
        className,
      )}
      {...props}
    >
      {active && (
        <motion.span
          layoutId={ctx?.layoutId}
          aria-hidden
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 38 }}
          // the chosen segment: a blue-tinted slab with its own foot (like a chosen answer card); flat and grey when disabled
          className="absolute inset-0 -z-10 rounded-md border-2 border-b-4 border-blue-300 bg-info-soft dark:border-blue-600 in-data-[disabled]:border-b-2 in-data-[disabled]:border-disabled dark:in-data-[disabled]:border-disabled in-data-[disabled]:bg-card"
        />
      )}
      {icon}
      {children}
    </ToggleGroupPrimitive.Item>
  );
});

/* ------------------------------------------------------------------ ToggleGroup */

/** A toggle key: a quiet slab that turns blue-tinted when on and sinks when pressed. */
export const toggleItemVariants = cva(
  'pressable face-quiet inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap border-2 border-(--neutral-edge) font-extrabold data-[state=on]:border-blue-300 data-[state=on]:[--edge:var(--color-blue-300)] data-[state=on]:[--face:var(--info-soft)] data-[state=on]:[--face-hover:var(--info-soft)] data-[state=on]:[--label:var(--info-text)] disabled:border-disabled disabled:data-[state=on]:border-border-strong disabled:data-[state=on]:[--face:var(--disabled)] disabled:data-[state=on]:[--edge:var(--border-strong)] disabled:data-[state=on]:[--label:var(--muted-foreground)] [&_svg]:shrink-0',
  {
    variants: {
      size: {
        // the button's corners for the same height (D-127)
        sm: `h-10 rounded-lg px-3 text-caption [&_svg]:size-4 ${SMALL_TARGET}`,
        md: 'h-12 rounded-lg px-4 text-small [&_svg]:size-5',
        lg: 'h-14 rounded-xl px-5 text-body [&_svg]:size-6',
        'icon-sm': `size-10 rounded-lg p-0 [&_svg]:size-5 ${SMALL_TARGET} after:-inset-x-1`,
        icon: 'size-12 rounded-lg p-0 [&_svg]:size-6',
        'icon-lg': 'size-14 rounded-xl p-0 [&_svg]:size-7',
      },
    },
    defaultVariants: { size: 'md' },
  },
);

type ToggleSize = NonNullable<VariantProps<typeof toggleItemVariants>['size']>;
const ToggleSizeContext = React.createContext<ToggleSize>('md');

export type ToggleGroupProps = React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Root> & { size?: ToggleSize };

/**
 * A group of toggle keys (D-125, Radix ToggleGroup): `type="single"` (one or none) or `type="multiple"` (any). Text,
 * icon + text or icon-only (with `aria-label`) keys; disabled keys stay flat.
 */
export const ToggleGroup = React.forwardRef<HTMLDivElement, ToggleGroupProps>(function ToggleGroup({ className, size = 'md', 'aria-labelledby': labelledBy, ...props }, ref) {
  const field = useFieldControl({ 'aria-labelledby': labelledBy }, { labelledBy: true });
  return (
    <ToggleSizeContext.Provider value={size}>
      <ToggleGroupPrimitive.Root
        ref={ref}
        data-slot="toggle-group"
        aria-labelledby={field['aria-labelledby']}
        className={cn('flex flex-wrap items-start gap-2', className)}
        {...props}
      />
    </ToggleSizeContext.Provider>
  );
});

export interface ToggleGroupItemProps extends React.ComponentPropsWithoutRef<typeof ToggleGroupPrimitive.Item> {
  size?: ToggleSize;
  icon?: React.ReactNode;
}

/** One key in a ToggleGroup. */
export const ToggleGroupItem = React.forwardRef<HTMLButtonElement, ToggleGroupItemProps>(function ToggleGroupItem({ className, size, icon, children, ...props }, ref) {
  const groupSize = React.useContext(ToggleSizeContext);
  return (
    <ToggleGroupPrimitive.Item ref={ref} data-slot="toggle-group-item" className={cn(toggleItemVariants({ size: size ?? groupSize }), className)} {...props}>
      {icon}
      {children}
    </ToggleGroupPrimitive.Item>
  );
});
