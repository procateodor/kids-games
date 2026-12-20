import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { CircleAlert, CircleCheck, Eye, EyeOff, Search, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Kbd, KbdGroup } from '../overlays/kbd';
import { useFieldContext, useFieldControl } from './field';
import { setNativeValue, useComposedRefs } from './utils';

export type FieldStatus = 'idle' | 'invalid' | 'valid' | 'disabled' | 'readonly';

/**
 * The shell every text-like control shares (D-125): a slab with a 2 px hairline and a 4 px foot, on the input fill. Its
 * corners are the button's of the same height (sm and md the theme's `lg` radius, lg its `xl`; D-127), so a field and a
 * key side by side match in every theme. Focus turns the border blue with a soft halo; invalid is red, valid green, disabled flat grey,
 * read-only quiet. Used by Input, Textarea, the Select and Combobox triggers.
 */
export const fieldShellVariants = cva(
  'relative flex w-full min-w-0 items-center border-2 border-b-4 text-foreground transition-[border-color,background-color,box-shadow] duration-150 ease-out',
  {
    variants: {
      size: {
        // the control heights (D-127): a key of the same size, edge included
        sm: 'min-h-(--control-sm) gap-2 rounded-lg px-3 text-small [&_svg]:size-4',
        md: 'min-h-(--control-md) gap-2 rounded-lg px-4 text-body [&_svg]:size-5',
        lg: 'min-h-(--control-lg) gap-3 rounded-xl px-4 text-h3 [&_svg]:size-6',
      },
      status: {
        idle: 'border-border-strong bg-input [&:not(:focus-within)]:hover:border-subtle focus-within:border-ring focus-within:bg-card focus-within:ring-4 focus-within:ring-ring/25',
        invalid: 'border-red-500 bg-input focus-within:border-red-600 focus-within:bg-card focus-within:ring-4 focus-within:ring-red-500/20',
        valid: 'border-green-500 bg-input focus-within:border-green-600 focus-within:bg-card focus-within:ring-4 focus-within:ring-green-500/20',
        disabled: 'cursor-not-allowed border-disabled bg-disabled text-disabled-foreground',
        readonly: 'border-border bg-muted focus-within:border-ring focus-within:ring-4 focus-within:ring-ring/25',
      },
    },
    defaultVariants: { size: 'md', status: 'idle' },
  },
);

/** The text element inside a shell: transparent, fills the row, no outline of its own (the shell shows focus). */
export const fieldTextClass =
  'h-full min-w-0 flex-1 bg-transparent py-2 font-bold text-inherit outline-none placeholder:font-semibold placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:placeholder:text-disabled-foreground';

/** Picks the shell status from the control's flags. */
export function fieldStatus({ disabled, readOnly, invalid, valid }: { disabled?: boolean; readOnly?: boolean; invalid?: boolean; valid?: boolean }): FieldStatus {
  if (disabled) return 'disabled';
  if (readOnly) return 'readonly';
  if (invalid) return 'invalid';
  if (valid) return 'valid';
  return 'idle';
}

/** The tick or the alert at a field's end, so colour is never the only signal. */
export function StatusIcon({ status }: { status: FieldStatus }) {
  if (status === 'invalid') return <CircleAlert aria-hidden className="shrink-0 text-danger-text" />;
  if (status === 'valid') return <CircleCheck aria-hidden className="shrink-0 text-success-text" />;
  return null;
}

/** A small round button that sits inside a field (clear, show password). */
export const InputButton = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(function InputButton(
  { className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      data-slot="input-button"
      className={cn(
        // a 36 px face with an invisible 44 px hit area
        'relative -my-1 inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-muted-foreground transition-[background-color,color,scale] duration-150 after:absolute after:-inset-1 hover:bg-muted hover:text-foreground active:scale-90 disabled:pointer-events-none disabled:opacity-0 [&_svg]:size-5',
        className,
      )}
      {...props}
    />
  );
});

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>, VariantProps<typeof fieldShellVariants> {
  /** An icon (or anything small) before the text. */
  leading?: React.ReactNode;
  /** An icon or an `InputButton` after the text. */
  trailing?: React.ReactNode;
  /** Shows a clear (×) button while there is text. */
  clearable?: boolean;
  /** Called after the clear button empties the field (onChange fires too). */
  onClear?: () => void;
  /** The clear button's accessible name. */
  clearLabel?: string;
  /** Marks the field wrong (red). A surrounding Field with an `error` does this for you. */
  invalid?: boolean;
  /** Marks the field right (green, with a tick). */
  valid?: boolean;
  /** Hides the tick / alert icon at the end. */
  hideStatusIcon?: boolean;
  /** Classes for the inner `<input>` (`className` styles the shell). */
  inputClassName?: string;
}

/**
 * The text input (D-125): sizes sm/md/lg; leading and trailing icons or buttons; a clear button; invalid, valid,
 * disabled and read-only states. `className` styles the shell, `inputClassName` the input. Inside a Field it wires
 * itself to the label and messages.
 */
export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    className, inputClassName, size, leading, trailing, clearable = false, onClear, clearLabel = 'Clear', invalid: invalidProp, valid: validProp,
    hideStatusIcon = false, disabled: disabledProp, required: requiredProp, readOnly, id: idProp, value, defaultValue, onChange, type = 'text',
    'aria-describedby': describedBy, ...props
  },
  ref,
) {
  const field = useFieldControl({ id: idProp, disabled: disabledProp, required: requiredProp, invalid: invalidProp, valid: validProp, 'aria-describedby': describedBy });
  const inner = React.useRef<HTMLInputElement>(null);
  const refs = useComposedRefs(ref, inner);
  const [filled, setFilled] = React.useState(() => String(value ?? defaultValue ?? '').length > 0);
  const isFilled = value !== undefined ? String(value).length > 0 : filled;
  const status = fieldStatus({ disabled: field.disabled, readOnly, invalid: field.invalid, valid: field.valid });

  const clear = () => {
    const el = inner.current;
    if (!el) return;
    setNativeValue(el, '');
    el.focus();
    onClear?.();
  };

  return (
    <div data-slot="input-shell" data-status={status} className={cn(fieldShellVariants({ size, status }), className)} onPointerDown={(e) => {
      // a tap on the shell's padding or an icon focuses the input
      if (e.target === e.currentTarget || (e.target as HTMLElement).closest('[data-slot=input-leading]')) {
        e.preventDefault();
        inner.current?.focus();
      }
    }}>
      {leading && <span data-slot="input-leading" className="flex shrink-0 items-center text-muted-foreground">{leading}</span>}
      <input
        ref={refs}
        data-slot="input"
        type={type}
        id={field.id}
        disabled={field.disabled}
        required={field.required}
        readOnly={readOnly}
        aria-invalid={field['aria-invalid']}
        aria-describedby={field['aria-describedby']}
        value={value}
        defaultValue={defaultValue}
        onChange={(e) => {
          setFilled(e.target.value.length > 0);
          onChange?.(e);
        }}
        className={cn(fieldTextClass, inputClassName)}
        {...props}
      />
      {clearable && !readOnly && !field.disabled && isFilled && (
        <InputButton aria-label={clearLabel} onClick={clear}>
          <X aria-hidden strokeWidth={3} />
        </InputButton>
      )}
      {!hideStatusIcon && <StatusIcon status={status} />}
      {trailing && <span data-slot="input-trailing" className="flex shrink-0 items-center text-muted-foreground">{trailing}</span>}
    </div>
  );
});

export interface PasswordInputProps extends Omit<InputProps, 'type' | 'trailing'> {
  /** The toggle's name while the password is hidden. */
  showLabel?: string;
  /** The toggle's name while the password shows. */
  hideLabel?: string;
}

/** A password field with a show / hide toggle (D-125); the toggle is a real button with a name and a pressed state. */
export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { showLabel = 'Show password', hideLabel = 'Hide password', autoComplete = 'current-password', ...props },
  ref,
) {
  const [visible, setVisible] = React.useState(false);
  // off with the field: its own `disabled`, or the Field around it
  const field = useFieldContext();
  const off = props.disabled ?? field?.disabled ?? false;
  return (
    <Input
      ref={ref}
      type={visible ? 'text' : 'password'}
      autoComplete={autoComplete}
      autoCapitalize="off"
      spellCheck={false}
      {...props}
      trailing={
        <InputButton aria-label={visible ? hideLabel : showLabel} aria-pressed={visible} disabled={off} onClick={() => setVisible((v) => !v)}>
          {visible ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </InputButton>
      }
    />
  );
});

export interface SearchInputProps extends Omit<InputProps, 'type'> {
  /**
   * A key that jumps to the field from anywhere on the page: `/` on its own (as on most sites' search; not while typing
   * in another field), or a letter with ⌘ (Mac) or Ctrl (`k`: ⌘K; mind a page-wide ⌘K such as a command palette). The
   * field shows the key while it is empty and not focused, on a device with a keyboard and a mouse (not on touch).
   */
  shortcut?: string;
}

/** Whether a key press lands in something the user types into (a field, an editor), so a bare-key shortcut leaves it alone. */
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/** A search field (D-125): a magnifier in front, a clear button once there is text, no native cancel cross, and an optional shortcut. */
export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  { leading, clearable = true, inputClassName, shortcut, trailing, value, defaultValue, className, ...props },
  ref,
) {
  const inner = React.useRef<HTMLInputElement>(null);
  const refs = useComposedRefs(ref, inner);
  const [mac] = React.useState(() => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
  const key = shortcut?.toLowerCase();
  const bare = key === '/';
  React.useEffect(() => {
    if (!key) return;
    const onKey = (e: KeyboardEvent) => {
      const hit = bare
        ? e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target)
        : (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === key;
      if (!hit) return;
      e.preventDefault();
      inner.current?.focus();
      inner.current?.select();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [key, bare]);
  const empty = String(value ?? defaultValue ?? '').length === 0;
  const hint = key && empty ? (
    <KbdGroup aria-hidden className="pointer-events-none transition-opacity group-focus-within/search:opacity-0 [@media(pointer:coarse)]:hidden">
      {!bare && <Kbd>{mac ? '⌘' : 'Ctrl'}</Kbd>}
      <Kbd>{bare ? '/' : key.toUpperCase()}</Kbd>
    </KbdGroup>
  ) : null;
  const named = key ? (bare ? '/' : `Meta+${key.toUpperCase()} Control+${key.toUpperCase()}`) : undefined;
  return (
    <Input
      ref={refs}
      type="search"
      enterKeyHint="search"
      autoComplete="off"
      leading={leading ?? <Search aria-hidden strokeWidth={2.75} />}
      clearable={clearable}
      value={value}
      defaultValue={defaultValue}
      trailing={trailing ?? hint}
      aria-keyshortcuts={named}
      inputClassName={cn('[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none', inputClassName)}
      className={cn('group/search', className)}
      {...props}
    />
  );
});
