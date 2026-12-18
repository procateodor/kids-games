import * as React from 'react';
import { cn } from '../../lib/cn';
import { useFieldControl } from './field';
import { fieldShellVariants, fieldStatus, fieldTextClass } from './input';
import { useComposedRefs } from './utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Grow with the text between `minRows` and `maxRows` (then scroll). On by default. */
  autoGrow?: boolean;
  minRows?: number;
  maxRows?: number;
  /** Shows „12 / 200” under the box (needs `maxLength` for the second number). */
  showCount?: boolean;
  /** Formats the counter, e.g. for another language. */
  formatCount?: (count: number, max: number | undefined) => string;
  invalid?: boolean;
  valid?: boolean;
  /** Classes for the outer wrapper (`className` styles the shell). */
  containerClassName?: string;
}

const LINE = 1.5; // the body text's line height, in em

/**
 * A multi-line text box (D-125): the same slab shell as Input; grows with its text; an optional character count that
 * warns near the limit and is read with the field. Inside a Field it wires itself to the label and messages.
 */
export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    className, containerClassName, autoGrow = true, minRows = 3, maxRows = 8, showCount = false, formatCount, invalid, valid, disabled, required, readOnly, id,
    value, defaultValue, onChange, maxLength, style, 'aria-describedby': describedBy, ...props
  },
  ref,
) {
  const countId = React.useId();
  const field = useFieldControl({ id, disabled, required, invalid, valid, 'aria-describedby': [describedBy, showCount ? countId : undefined].filter(Boolean).join(' ') || undefined });
  const inner = React.useRef<HTMLTextAreaElement>(null);
  const refs = useComposedRefs(ref, inner);
  const [length, setLength] = React.useState(() => String(value ?? defaultValue ?? '').length);
  const count = value !== undefined ? String(value).length : length;
  const status = fieldStatus({ disabled: field.disabled, readOnly, invalid: field.invalid, valid: field.valid });

  const resize = React.useCallback(() => {
    const el = inner.current;
    if (!el || !autoGrow) return;
    el.style.height = 'auto';
    const cs = getComputedStyle(el);
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * LINE;
    const pad = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const max = lh * maxRows + pad;
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
    el.style.overflowY = el.scrollHeight > max ? 'auto' : 'hidden';
  }, [autoGrow, maxRows]);

  React.useLayoutEffect(resize, [resize, value]);

  const near = maxLength !== undefined && count >= maxLength * 0.9;
  return (
    <div data-slot="textarea-container" className={cn('grid gap-1.5', containerClassName)}>
      <div data-slot="textarea-shell" data-status={status} className={cn(fieldShellVariants({ size: 'md', status }), 'items-stretch', className)}>
        <textarea
          ref={refs}
          data-slot="textarea"
          id={field.id}
          disabled={field.disabled}
          required={field.required}
          readOnly={readOnly}
          aria-invalid={field['aria-invalid']}
          aria-describedby={field['aria-describedby']}
          value={value}
          defaultValue={defaultValue}
          maxLength={maxLength}
          rows={minRows}
          onChange={(e) => {
            setLength(e.target.value.length);
            resize();
            onChange?.(e);
          }}
          style={{ minHeight: `calc(${minRows * LINE}em + 1.5rem)`, ...style }}
          className={cn(fieldTextClass, 'resize-none py-3 leading-normal', !autoGrow && 'resize-y')}
          {...props}
        />
      </div>
      {showCount && (
        <p
          id={countId}
          aria-live={near ? 'polite' : 'off'}
          className={cn('justify-self-end text-caption font-bold tabular-nums transition-colors', near ? 'text-warning-text' : 'text-muted-foreground', field.disabled && 'text-disabled-foreground')}
        >
          {formatCount ? formatCount(count, maxLength) : maxLength !== undefined ? `${count} / ${maxLength}` : String(count)}
        </p>
      )}
    </div>
  );
});
