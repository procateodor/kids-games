import * as React from 'react';
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../../lib/cn';
import { ControlRow } from './control-row';
import { useFieldControl } from './field';

export interface RadioGroupProps extends React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root> {
  invalid?: boolean;
}

/**
 * A radio group (D-125, Radix RadioGroup): one choice out of a few, arrow keys move between them. Inside a Fieldset
 * it is named by the legend and described by its messages.
 */
export const RadioGroup = React.forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup(
  { className, invalid, disabled, required, 'aria-describedby': describedBy, 'aria-labelledby': labelledBy, ...props },
  ref,
) {
  const field = useFieldControl({ disabled, required, invalid, 'aria-describedby': describedBy, 'aria-labelledby': labelledBy }, { labelledBy: true });
  return (
    <RadioGroupPrimitive.Root
      ref={ref}
      data-slot="radio-group"
      data-invalid={field.invalid || undefined}
      disabled={field.disabled}
      required={field.required}
      aria-invalid={field['aria-invalid']}
      aria-describedby={field['aria-describedby']}
      aria-labelledby={field['aria-labelledby']}
      className={cn('group/radios grid gap-1', className)}
      {...props}
    />
  );
});

export interface RadioGroupItemProps extends Omit<React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>, 'children'> {
  label?: React.ReactNode;
  description?: React.ReactNode;
  size?: 'md' | 'lg';
  rowClassName?: string;
}

/** One radio: a round slab that fills with a blue dot when chosen (the dot pops in). */
export const RadioGroupItem = React.forwardRef<HTMLButtonElement, RadioGroupItemProps>(function RadioGroupItem(
  { className, rowClassName, label, description, size = 'md', disabled, id, ...props },
  ref,
) {
  const base = React.useId();
  const itemId = id ?? `${base}-item`;
  const reduce = useReducedMotion();
  const dot = (
    <RadioGroupPrimitive.Item
      ref={ref}
      data-slot="radio"
      id={itemId}
      disabled={disabled}
      aria-labelledby={label ? `${base}-label` : props['aria-labelledby']}
      aria-describedby={description ? `${base}-description` : props['aria-describedby']}
      className={cn(
        'group/radio relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-b-4 border-border-strong bg-card outline-none transition-[border-color,background-color,translate] duration-150 ease-out after:absolute after:-inset-2 after:rounded-full hover:border-subtle active:translate-y-0.5 active:border-b-2 active:mb-0.5',
        'data-[state=checked]:border-blue-500 data-[state=checked]:hover:border-blue-500',
        'group-data-[invalid]/radios:border-red-500',
        'disabled:cursor-not-allowed disabled:border-disabled disabled:bg-disabled disabled:hover:border-disabled disabled:active:translate-y-0 disabled:active:border-b-4 disabled:active:mb-0 disabled:data-[state=checked]:border-disabled',
        size === 'lg' ? 'size-9' : 'size-7',
        className,
      )}
      {...props}
    >
      <RadioGroupPrimitive.Indicator asChild>
        <motion.span
          initial={reduce ? false : { scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 700, damping: 20 }}
          className={cn('rounded-full bg-blue-500 group-disabled/radio:bg-disabled-foreground', size === 'lg' ? 'size-4' : 'size-3')}
        />
      </RadioGroupPrimitive.Indicator>
    </RadioGroupPrimitive.Item>
  );
  if (!label) return dot;
  return (
    <ControlRow htmlFor={itemId} control={dot} label={label} labelId={`${base}-label`} description={description} descriptionId={`${base}-description`} disabled={disabled} className={rowClassName} />
  );
});
