import * as React from 'react';
import { cn } from '../../lib/cn';
import { Button, type ButtonProps } from '../button';
import { Input, type InputProps } from './input';
import { useFieldContext } from './field';

/** The key inside the field, per field size: a smaller key with a shallower press, so face and edge fit inside the shell;
 * its corners are the shell's less the inset, so the two are concentric in every theme. */
const KEY = {
  sm: 'h-8 rounded-[calc(var(--radius-lg)-6px)] px-3 text-[0.75rem] [--depth:2px] [&_svg]:size-3.5',
  md: 'h-9 rounded-[calc(var(--radius-lg)-6px)] px-3.5 text-caption [--depth:3px] [&_svg]:size-4',
  lg: 'h-11 rounded-[calc(var(--radius-xl)-6px)] px-4 text-button [--depth:4px] [&_svg]:size-5',
} as const;

export interface ActionInputProps extends Omit<InputProps, 'trailing'> {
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
}

/**
 * A field with its key inside it (D-127), at the field's right end: an e-mail and „Anunțați-mă”, a search and „Caută”.
 * The key is a smaller pressable slab whose face and edge sit inside the shell at every size, so the row is one shape
 * of one height; the field keeps its states (focus, invalid, valid, disabled) around both. Inside a Field the input
 * wires itself to the label and messages. For a key beside the field instead, see InputWithAction.
 */
export const ActionInput = React.forwardRef<HTMLInputElement, ActionInputProps>(function ActionInput(
  { actionLabel, actionIcon, actionVariant = 'secondary', actionType = 'submit', actionDisabled, onAction, size, disabled, className, ...props },
  ref,
) {
  const field = useFieldContext();
  const off = disabled || field?.disabled || actionDisabled;
  return (
    <Input
      ref={ref}
      size={size}
      disabled={disabled}
      className={cn('pr-1.5', className)}
      trailing={
        <Button type={actionType} variant={actionVariant} size="sm" trailing={actionIcon} disabled={off} onClick={onAction}
          data-slot="action-input-key" className={KEY[size ?? 'md']}>
          {actionLabel}
        </Button>
      }
      {...props}
    />
  );
});
