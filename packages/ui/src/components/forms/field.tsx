import * as React from 'react';
import { Label as LabelPrimitive } from 'radix-ui';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { cn } from '../../lib/cn';

/* ------------------------------------------------------------------ Label */

export interface LabelProps extends React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> {
  /** Adds a red asterisk (hidden from screen readers: the control itself carries `required`). */
  required?: boolean;
  /** Adds a quiet „(optional)” after the text; pass the word in your language. */
  optional?: React.ReactNode;
  /** Greys the label out with its control. */
  disabled?: boolean;
}

/** A form label (D-125): bold, heading-coloured, clickable to focus its control (Radix Label). */
export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(function Label(
  { className, required, optional, disabled, children, ...props },
  ref,
) {
  return (
    <LabelPrimitive.Root
      ref={ref}
      data-slot="label"
      data-disabled={disabled || undefined}
      className={cn(
        'inline-flex select-none items-baseline gap-1 text-small font-extrabold text-heading data-[disabled]:cursor-not-allowed data-[disabled]:text-disabled-foreground',
        className,
      )}
      {...props}
    >
      {children}
      {required && <span aria-hidden className="text-danger-text">*</span>}
      {optional && <span className="font-bold text-muted-foreground">{optional}</span>}
    </LabelPrimitive.Root>
  );
});

/* ------------------------------------------------------------------ Field context */

export interface FieldContextValue {
  /** The control's id (the label points at it). */
  id: string;
  labelId: string;
  descriptionId?: string;
  messageId?: string;
  invalid: boolean;
  valid: boolean;
  disabled: boolean;
  required: boolean;
}

const FieldContext = React.createContext<FieldContextValue | null>(null);

/** The surrounding Field or Fieldset, if any. */
export function useFieldContext() {
  return React.useContext(FieldContext);
}

interface FieldControlOverrides {
  id?: string;
  disabled?: boolean;
  required?: boolean;
  invalid?: boolean;
  valid?: boolean;
  'aria-describedby'?: string;
  'aria-labelledby'?: string;
}

/**
 * Wires a control to its Field: id, `aria-describedby` (helper + message), `aria-invalid`, disabled and required.
 * Props given on the control win. Group controls ask for `labelledBy` (a label's `for` cannot name a group).
 */
export function useFieldControl(props: FieldControlOverrides, { labelledBy = false }: { labelledBy?: boolean } = {}) {
  const field = useFieldContext();
  const fallbackId = React.useId();
  const invalid = props.invalid ?? field?.invalid ?? false;
  const valid = !invalid && (props.valid ?? field?.valid ?? false);
  const describedBy = [props['aria-describedby'], field?.descriptionId, field?.messageId].filter(Boolean).join(' ') || undefined;
  return {
    id: props.id ?? field?.id ?? fallbackId,
    disabled: props.disabled ?? field?.disabled ?? false,
    required: props.required ?? field?.required ?? false,
    invalid,
    valid,
    'aria-describedby': describedBy,
    'aria-labelledby': props['aria-labelledby'] ?? (labelledBy ? field?.labelId : undefined),
    'aria-invalid': invalid || undefined,
  };
}

/* ------------------------------------------------------------------ messages */

/** Helper text under a control: quiet, small. */
export function FieldDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p data-slot="field-description" className={cn('text-caption font-semibold text-muted-foreground', className)} {...props} />;
}

/**
 * The line under a control that says what is wrong (red, with an icon) or that it is fine (green, with a tick). It
 * slides in gently; colour is never the only signal.
 */
export function FieldMessage({ tone = 'error', className, children, ...props }: React.HTMLAttributes<HTMLParagraphElement> & { tone?: 'error' | 'success' }) {
  const Icon = tone === 'error' ? CircleAlert : CircleCheck;
  return (
    <p
      data-slot="field-message"
      data-tone={tone}
      className={cn('flex items-start gap-1.5 text-caption font-bold', tone === 'error' ? 'text-danger-text' : 'text-success-text', className)}
      {...props}
    >
      <Icon aria-hidden className="mt-px size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

function AnimatedMessage({ id, error, success, reserve = false }: { id: string; error?: React.ReactNode; success?: React.ReactNode; reserve?: boolean }) {
  const reduce = useReducedMotionConfig();
  const content = error || success;
  const tone = error ? 'error' : 'success';
  return (
    // a polite live region that always exists, so a message appearing after a check is announced
    // (-mt-2 cancels the parent's gap while it is empty; the message brings its own top padding). With `reserve` the
    // line is always there (its top padding and one caption line), so a message fades in without moving anything.
    <div aria-live="polite" className={cn('-mt-2', reserve && 'min-h-[calc(0.5rem+0.8125rem*1.35)]')}>
      <AnimatePresence initial={false}>
        {content ? (
          <motion.div
            key={tone}
            initial={reduce ? false : reserve ? { opacity: 0, y: -4 } : { opacity: 0, y: -4, height: 0 }}
            animate={reserve ? { opacity: 1, y: 0 } : { opacity: 1, y: 0, height: 'auto' }}
            exit={reduce ? { opacity: 0 } : reserve ? { opacity: 0, y: -4 } : { opacity: 0, y: -4, height: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            <FieldMessage id={id} tone={tone} className="pt-2">{content}</FieldMessage>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ Field */

export interface FieldProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The label text. */
  label?: React.ReactNode;
  /** Helper text shown under the control (and read with it). */
  description?: React.ReactNode;
  /** What is wrong: turns the field red and shows the message with an icon. `true` marks it invalid with no text. */
  error?: React.ReactNode;
  /** A positive message: turns the field green, with a tick. */
  success?: React.ReactNode;
  required?: boolean;
  /** The „(optional)” marker text after the label. */
  optional?: React.ReactNode;
  disabled?: boolean;
  /** The control's id; generated when left out. */
  controlId?: string;
  /** Something at the label's right end (a counter, a link). */
  labelAside?: React.ReactNode;
  /**
   * Keep a line for the message even while there is none, so an error or a tick appearing after a check does not move
   * the page (a sign-up beside other content, a card that would grow). A message longer than a line still adds lines.
   */
  reserveMessage?: boolean;
  children: React.ReactNode;
}

/**
 * A form field (D-125): label, control, helper text and message, wired together. The control inside (Input,
 * Textarea, Select, Combobox, NumberStepper...) reads the Field and gets its id, `aria-describedby`, `aria-invalid`,
 * disabled and required by itself.
 */
export const Field = React.forwardRef<HTMLDivElement, FieldProps>(function Field(
  { label, description, error, success, required = false, optional, disabled = false, controlId, labelAside, reserveMessage = false, className, children, ...props },
  ref,
) {
  const base = React.useId();
  const id = controlId ?? `${base}-control`;
  const invalid = Boolean(error);
  const hasText = (error && error !== true) || success;
  const value: FieldContextValue = {
    id,
    labelId: `${base}-label`,
    descriptionId: description ? `${base}-description` : undefined,
    messageId: hasText ? `${base}-message` : undefined,
    invalid,
    valid: !invalid && Boolean(success),
    disabled,
    required,
  };
  return (
    <FieldContext.Provider value={value}>
      <div ref={ref} data-slot="field" data-invalid={invalid || undefined} data-disabled={disabled || undefined} className={cn('grid gap-2', className)} {...props}>
        {(label || labelAside) && (
          <div className="flex items-baseline justify-between gap-3">
            {label && <Label id={value.labelId} htmlFor={id} required={required} optional={optional} disabled={disabled}>{label}</Label>}
            {labelAside}
          </div>
        )}
        {children}
        {description && <FieldDescription id={value.descriptionId}>{description}</FieldDescription>}
        <AnimatedMessage id={`${base}-message`} error={error === true ? undefined : error} success={invalid ? undefined : success} reserve={reserveMessage} />
      </div>
    </FieldContext.Provider>
  );
});

/* ------------------------------------------------------------------ Fieldset */

export interface FieldsetProps extends Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'children'> {
  /** The group's name (a legend). */
  legend: React.ReactNode;
  description?: React.ReactNode;
  error?: React.ReactNode;
  success?: React.ReactNode;
  required?: boolean;
  optional?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * A group of controls under one legend (D-125): radios, choice cards, toggles, a PIN. Group controls inside read it
 * and get `aria-labelledby`, `aria-describedby` and `aria-invalid`.
 */
export const Fieldset = React.forwardRef<HTMLFieldSetElement, FieldsetProps>(function Fieldset(
  { legend, description, error, success, required = false, optional, disabled = false, className, children, ...props },
  ref,
) {
  const base = React.useId();
  const invalid = Boolean(error);
  const hasText = (error && error !== true) || success;
  const value: FieldContextValue = {
    id: `${base}-control`,
    labelId: `${base}-legend`,
    descriptionId: description ? `${base}-description` : undefined,
    messageId: hasText ? `${base}-message` : undefined,
    invalid,
    valid: !invalid && Boolean(success),
    disabled,
    required,
  };
  return (
    <FieldContext.Provider value={value}>
      <fieldset ref={ref} data-slot="fieldset" disabled={disabled} data-invalid={invalid || undefined} className={cn('m-0 grid min-w-0 gap-3 border-0 p-0', className)} {...props}>
        <legend id={value.labelId} className="mb-1.5 inline-flex items-baseline gap-1 p-0 text-small font-extrabold text-heading">
          {legend}
          {required && <span aria-hidden className="text-danger-text">*</span>}
          {optional && <span className="font-bold text-muted-foreground">{optional}</span>}
        </legend>
        {description && <FieldDescription id={value.descriptionId} className="-mt-1.5">{description}</FieldDescription>}
        {children}
        <AnimatedMessage id={`${base}-message`} error={error === true ? undefined : error} success={invalid ? undefined : success} />
      </fieldset>
    </FieldContext.Provider>
  );
});
