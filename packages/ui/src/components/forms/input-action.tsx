import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button, type ButtonProps } from '../button';
import { Input, type InputProps } from './input';
import { useFieldContext } from './field';


export interface InputWithActionProps extends InputProps {
  /** The key's label. */
  actionLabel: React.ReactNode;
  /** An icon after the label. */
  actionIcon?: React.ReactNode;
  /** The key's paint; `secondary` by default. */
  actionVariant?: ButtonProps['variant'];
  /** `submit` (default: the key sends the surrounding form) or `button`. */
  actionType?: 'submit' | 'button';
  /** Turns the key off, e.g. until the text is valid; the field stays editable. */
  actionDisabled?: boolean;
  onAction?: React.MouseEventHandler<HTMLButtonElement>;
  /** Classes for the row (`className` styles the field's shell, as on Input). */
  rowClassName?: string;
}

/**
 * A field with its action key beside it (D-127): an e-mail and „Anunțați-mă”, a code and „Verifică”. A key and a field
 * of the same size have the same height (the control heights), so they line up in every theme; on a narrow screen the
 * key drops under the field, full width. Inside a Field the input wires itself to the label and messages.
 */
export const InputWithAction = React.forwardRef<HTMLInputElement, InputWithActionProps>(function InputWithAction(
  { actionLabel, actionIcon, actionVariant = 'secondary', actionType = 'submit', actionDisabled, onAction, rowClassName, size, className, disabled, ...props },
  ref,
) {
  const field = useFieldContext();
  const off = disabled || field?.disabled || actionDisabled;
  return (
    <div data-slot="input-with-action" className={cn('flex flex-col gap-2 sm:flex-row sm:items-start', rowClassName)}>
      <Input ref={ref} size={size} disabled={disabled} className={cn('flex-1', className)} {...props} />
      <Button type={actionType} variant={actionVariant} size={size === 'lg' ? 'lg' : size === 'sm' ? 'sm' : 'md'} trailing={actionIcon}
        disabled={off} onClick={onAction} className="w-full sm:w-auto">
        {actionLabel}
      </Button>
    </div>
  );
});
