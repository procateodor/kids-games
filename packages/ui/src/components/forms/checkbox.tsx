import * as React from 'react';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';
import { motion, useReducedMotion } from 'motion/react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { ControlRow } from './control-row';
import { useFieldControl } from './field';

/** The tick box: a small slab key (2 px hairline, 4 px foot) that turns blue when ticked and sinks a little when pressed. */
export const checkboxBoxVariants = cva(
  // `after` widens the hit area to 44 px when the box stands alone
  'group/box relative inline-flex shrink-0 cursor-pointer items-center justify-center border-2 border-b-4 outline-none transition-[background-color,border-color,translate] duration-150 ease-out after:absolute after:-inset-2 active:translate-y-0.5 active:border-b-2 active:mb-0.5 disabled:cursor-not-allowed disabled:active:translate-y-0 disabled:active:border-b-4 disabled:active:mb-0',
  {
    variants: {
      size: { md: 'size-7 rounded-sm', lg: 'size-9 rounded-[calc(var(--radius-sm)*1.25)]' },
      invalid: {
        false: 'border-border-strong bg-card hover:border-subtle data-[state=checked]:border-blue-600 data-[state=checked]:bg-blue-500 data-[state=indeterminate]:border-blue-600 data-[state=indeterminate]:bg-blue-500',
        true: 'border-red-500 bg-danger-soft data-[state=checked]:border-red-600 data-[state=checked]:bg-red-500 data-[state=indeterminate]:border-red-600 data-[state=indeterminate]:bg-red-500',
      },
    },
    defaultVariants: { size: 'md', invalid: false },
  },
);

const disabledBox = 'disabled:border-disabled disabled:bg-disabled disabled:hover:border-disabled disabled:data-[state=checked]:border-disabled disabled:data-[state=checked]:bg-disabled disabled:data-[state=indeterminate]:border-disabled disabled:data-[state=indeterminate]:bg-disabled';

export interface CheckboxProps extends Omit<React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>, 'children'> {
  /** The text beside the box; the whole row becomes the target. */
  label?: React.ReactNode;
  /** A quieter second line under the label. */
  description?: React.ReactNode;
  size?: 'md' | 'lg';
  invalid?: boolean;
  /** Classes for the row (when there is a label). */
  rowClassName?: string;
}

/**
 * A checkbox (D-125, Radix Checkbox): unchecked, checked, indeterminate (`checked="indeterminate"`), invalid,
 * disabled; with a label and a description or alone (then give it an `aria-label`). The tick draws itself with a
 * small pop.
 */
export const Checkbox = React.forwardRef<HTMLButtonElement, CheckboxProps>(function Checkbox(
  { className, rowClassName, label, description, size = 'md', invalid, disabled, required, id, 'aria-describedby': describedBy, ...props },
  ref,
) {
  const base = React.useId();
  const descriptionId = description ? `${base}-description` : undefined;
  const field = useFieldControl({ id, disabled, required, invalid, 'aria-describedby': [describedBy, descriptionId].filter(Boolean).join(' ') || undefined });
  const reduce = useReducedMotion();
  const box = (
    <CheckboxPrimitive.Root
      ref={ref}
      data-slot="checkbox"
      id={field.id}
      disabled={field.disabled}
      required={field.required}
      aria-invalid={field['aria-invalid']}
      aria-describedby={field['aria-describedby']}
      aria-labelledby={label ? `${base}-label` : props['aria-labelledby']}
      className={cn(checkboxBoxVariants({ size, invalid: field.invalid }), disabledBox, className)}
      {...props}
    >
      <CheckboxPrimitive.Indicator asChild>
        <motion.span
          initial={reduce ? false : { scale: 0.4, rotate: -12 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 600, damping: 18 }}
          className="flex items-center justify-center text-white group-disabled/box:text-disabled-foreground"
        >
          <svg viewBox="0 0 24 24" aria-hidden className={cn('group-data-[state=indeterminate]/box:hidden', size === 'lg' ? 'size-6' : 'size-5')} fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
            <motion.path d="M5 12.5 9.8 17 19 7" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1], delay: 0.04 }} />
          </svg>
          <svg viewBox="0 0 24 24" aria-hidden className={cn('hidden group-data-[state=indeterminate]/box:block', size === 'lg' ? 'size-6' : 'size-5')} fill="none" stroke="currentColor" strokeWidth={4} strokeLinecap="round">
            <path d="M6 12h12" />
          </svg>
        </motion.span>
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
  if (!label) return box;
  return (
    <ControlRow htmlFor={field.id} control={box} label={label} labelId={`${base}-label`} description={description} descriptionId={descriptionId} disabled={field.disabled} className={rowClassName} />
  );
});
