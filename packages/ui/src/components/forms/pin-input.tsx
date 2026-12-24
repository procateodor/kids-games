import * as React from 'react';
import { useAnimate, useReducedMotionConfig } from 'motion/react';
import { cn } from '../../lib/cn';
import { useFieldControl } from './field';
import { useComposedRefs, useControllable } from './utils';

export interface PinInputProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** How many boxes (4–6). */
  length?: 4 | 5 | 6;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Called once every box is filled. */
  onComplete?: (value: string) => void;
  /** Show dots instead of the digits (a parent gate code). */
  mask?: boolean;
  /** Digits only (default) or letters and digits. */
  type?: 'numeric' | 'alphanumeric';
  size?: 'md' | 'lg';
  disabled?: boolean;
  /** Red boxes and a gentle shake (e.g. a wrong code). */
  invalid?: boolean;
  /** Green boxes (the code was right). */
  valid?: boolean;
  /** Name for the whole code when there is no Field / Fieldset label. */
  'aria-label'?: string;
  /** Builds each box's name, e.g. (i, n) => `Cifra ${i} din ${n}`. */
  boxLabel?: (index: number, length: number) => string;
  /** Submits the code with a form. */
  name?: string;
  /** Goes on the first box (labels and error links focus it). */
  id?: string;
  /** Use the browser's one-time-code autofill (SMS codes). Off for a parent gate. */
  oneTimeCode?: boolean;
}

/**
 * A PIN / code input (D-125): 4–6 slab boxes, one character each. Typing moves forward, Backspace moves back, arrows
 * move, pasting fills every box. `mask` shows dots (for a parent gate). Invalid shakes gently; valid turns green.
 */
export const PinInput = React.forwardRef<HTMLDivElement, PinInputProps>(function PinInput(
  {
    length = 4, value: valueProp, defaultValue = '', onValueChange, onComplete, mask = false, type = 'numeric', size = 'lg', disabled, invalid, valid, boxLabel = (i, n) => `Digit ${i} of ${n}`,
    name, oneTimeCode = false, id, className, 'aria-label': ariaLabel, 'aria-describedby': describedBy, 'aria-labelledby': labelledBy, ...props
  },
  ref,
) {
  const field = useFieldControl({ id, disabled, invalid, valid, 'aria-describedby': describedBy, 'aria-labelledby': labelledBy }, { labelledBy: true });
  const [value, setValue] = useControllable(valueProp, defaultValue, onValueChange);
  const inputs = React.useRef<Array<HTMLInputElement | null>>([]);
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const refs = useComposedRefs(ref, scope);
  const reduce = useReducedMotionConfig();
  const allowed = type === 'numeric' ? /[0-9]/ : /[0-9a-zA-Z]/;
  const chars = Array.from({ length }, (_, i) => value[i] ?? '');
  // the latest value, ahead of React's re-render: focus moves to the next box inside the same keystroke, and that
  // box's onFocus must already see the new character or it sends focus back to the first empty box
  const latest = React.useRef(value);
  latest.current = value;

  React.useEffect(() => {
    if (!field.invalid || reduce || !scope.current) return;
    animate(scope.current, { x: [0, -8, 7, -5, 3, 0] }, { duration: 0.42, ease: 'easeOut' });
  }, [field.invalid, reduce, animate, scope]);

  const commit = (next: string) => {
    const clean = next.slice(0, length);
    latest.current = clean;
    setValue(clean);
    if (clean.length === length) onComplete?.(clean);
  };
  const focusBox = (i: number) => {
    const el = inputs.current[Math.max(0, Math.min(length - 1, i))];
    el?.focus();
    el?.select();
  };
  const writeAt = (i: number, text: string) => {
    const typed = [...text].filter((c) => allowed.test(c)).map((c) => (type === 'alphanumeric' ? c.toUpperCase() : c));
    if (typed.length === 0) return;
    const next = [...chars];
    typed.forEach((c, k) => {
      if (i + k < length) next[i + k] = c;
    });
    commit(next.join(''));
    // move on only when there is a box after this one: refocusing the same (last) box would select the digit just typed
    const to = Math.min(i + typed.length, length - 1);
    if (to !== i) focusBox(to);
  };

  const status = field.disabled ? 'disabled' : field.invalid ? 'invalid' : field.valid ? 'valid' : 'idle';
  return (
    <div
      ref={refs}
      role="group"
      data-slot="pin-input"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabel ? undefined : field['aria-labelledby']}
      aria-describedby={field['aria-describedby']}
      className={cn('inline-flex gap-2 sm:gap-3', className)}
      {...props}
    >
      {chars.map((c, i) => (
        <input
          key={i}
          ref={(el) => {
            inputs.current[i] = el;
          }}
          // the first box carries the id, so a label or an error-summary link lands on it
          id={i === 0 ? field.id : undefined}
          data-slot="pin-input-box"
          data-filled={c.trim() ? '' : undefined}
          // masked with text-security, not type=password, so password managers stay out of a parent gate
          type="text"
          inputMode={type === 'numeric' ? 'numeric' : 'text'}
          pattern={type === 'numeric' ? '[0-9]*' : undefined}
          autoComplete={oneTimeCode && i === 0 ? 'one-time-code' : 'off'}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={length}
          disabled={field.disabled}
          aria-label={boxLabel(i + 1, length)}
          aria-invalid={field['aria-invalid']}
          value={c.trim()}
          onFocus={(e) => {
            // the code fills from the left: a tap on a later empty box lands on the first empty one
            if (i > latest.current.length) focusBox(latest.current.length);
            else e.currentTarget.select();
          }}
          onChange={(e) => {
            const text = e.target.value;
            // the box held one character: what was typed is what differs from it
            writeAt(i, text.length > 1 && text.startsWith(c) ? text.slice(c.length) : text);
          }}
          onPaste={(e) => {
            e.preventDefault();
            writeAt(i, e.clipboardData.getData('text'));
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace') {
              e.preventDefault();
              const next = [...chars];
              const at = c.trim() ? i : i - 1;
              if (at < 0) return;
              next.splice(at, 1);
              commit(next.join(''));
              focusBox(at);
            } else if (e.key === 'ArrowLeft') {
              e.preventDefault();
              focusBox(i - 1);
            } else if (e.key === 'ArrowRight') {
              e.preventDefault();
              focusBox(i + 1);
            } else if (e.key === 'Home') {
              e.preventDefault();
              focusBox(0);
            } else if (e.key === 'End') {
              e.preventDefault();
              focusBox(length - 1);
            }
          }}
          className={cn(
            'rounded-xl border-2 border-b-4 bg-input text-center font-black text-heading caret-transparent outline-none transition-[border-color,background-color,scale] duration-150 ease-spring focus-visible:outline-none',
            size === 'lg' ? 'h-(--control-lg) w-13 text-h1 sm:w-14' : 'h-(--control-md) w-11 text-h2',
            mask && '[-webkit-text-security:disc]',
            status === 'idle' && 'border-border-strong hover:border-subtle focus:scale-105 focus:border-ring focus:bg-card data-[filled]:border-blue-300',
            status === 'invalid' && 'border-red-500 bg-danger-soft text-danger-text focus:scale-105 focus:border-red-600',
            status === 'valid' && 'border-green-500 bg-success-soft text-success-text',
            status === 'disabled' && 'cursor-not-allowed border-disabled bg-disabled text-disabled-foreground',
          )}
        />
      ))}
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  );
});
