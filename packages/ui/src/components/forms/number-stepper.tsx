import * as React from 'react';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from '../button';
import { useFieldControl } from './field';
import { useControllable } from './utils';

export interface NumberStepperProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** md: 48 px keys; lg: 56 px keys for children. */
  size?: 'md' | 'lg';
  disabled?: boolean;
  invalid?: boolean;
  /** Shapes the number for eyes and ears (e.g. „5 ani”); aria-valuetext uses it too. */
  formatValue?: (value: number) => string;
  /** Names for the − and + keys. */
  decrementLabel?: string;
  incrementLabel?: string;
  /** The spin button's name when there is no Field label. */
  'aria-label'?: string;
  /** Submits the number with a form. */
  name?: string;
  id?: string;
}

/**
 * A number stepper (D-125): − value + with chunky pressable keys. The value is a spin button (arrows, Page Up/Down,
 * Home/End); the ends switch their key off at `min` / `max`. The number rolls up or down as it changes.
 */
export const NumberStepper = React.forwardRef<HTMLDivElement, NumberStepperProps>(function NumberStepper(
  {
    value: valueProp, defaultValue, onValueChange, min = 0, max = 99, step = 1, size = 'md', disabled, invalid, formatValue = String,
    decrementLabel = 'Less', incrementLabel = 'More', name, id, className, 'aria-label': ariaLabel, 'aria-describedby': describedBy, ...props
  },
  ref,
) {
  const field = useFieldControl({ id, disabled, invalid, 'aria-describedby': describedBy }, { labelledBy: true });
  const [value, setValue] = useControllable(valueProp, defaultValue ?? min, onValueChange);
  const [direction, setDirection] = React.useState<1 | -1>(1);
  const reduce = useReducedMotionConfig();
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const go = (next: number) => {
    const c = clamp(next);
    if (c === value || field.disabled) return;
    setDirection(c > value ? 1 : -1);
    setValue(c);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const big = step * 10;
    const map: Record<string, number> = { ArrowUp: value + step, ArrowRight: value + step, ArrowDown: value - step, ArrowLeft: value - step, PageUp: value + big, PageDown: value - big, Home: min, End: max };
    const next = map[e.key];
    if (next === undefined) return;
    e.preventDefault();
    go(next);
  };
  const key = size === 'lg' ? 'icon-lg' : 'icon';
  return (
    <div ref={ref} data-slot="number-stepper" className={cn('inline-flex items-start gap-3', className)} {...props}>
      <Button type="button" variant="neutral" size={key} tabIndex={-1} aria-label={decrementLabel} disabled={field.disabled || value <= min} onClick={() => go(value - step)}>
        <Minus aria-hidden strokeWidth={3.5} />
      </Button>
      <div
        id={field.id}
        role="spinbutton"
        tabIndex={field.disabled ? -1 : 0}
        aria-valuenow={value}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuetext={formatValue(value)}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel ? undefined : field['aria-labelledby']}
        aria-describedby={field['aria-describedby']}
        aria-invalid={field['aria-invalid']}
        aria-disabled={field.disabled || undefined}
        onKeyDown={onKeyDown}
        className={cn(
          'relative grid min-w-16 place-items-center overflow-hidden rounded-lg border-2 border-b-4 px-3 font-black tabular-nums text-heading transition-colors',
          // the box's 4 px foot lines up with the keys' 4 px edge
          size === 'lg' ? 'h-(--control-lg) min-w-20 text-h1' : 'h-(--control-md) text-h2',
          field.invalid ? 'border-red-500 bg-input' : 'border-border-strong bg-input focus-visible:border-ring',
          field.disabled && 'border-disabled bg-disabled text-disabled-foreground',
        )}
      >
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.span
            key={value}
            custom={direction}
            initial={reduce ? { opacity: 0 } : { y: direction * 18, opacity: 0, scale: 0.8 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { y: direction * -18, opacity: 0, scale: 0.8 }}
            transition={reduce ? { duration: 0.1 } : { type: 'spring', stiffness: 520, damping: 30 }}
            className="col-start-1 row-start-1 whitespace-nowrap"
          >
            {formatValue(value)}
          </motion.span>
        </AnimatePresence>
      </div>
      <Button type="button" variant="neutral" size={key} tabIndex={-1} aria-label={incrementLabel} disabled={field.disabled || value >= max} onClick={() => go(value + step)}>
        <Plus aria-hidden strokeWidth={3.5} />
      </Button>
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  );
});
