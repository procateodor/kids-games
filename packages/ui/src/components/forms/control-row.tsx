import * as React from 'react';
import { cn } from '../../lib/cn';

export interface ControlRowProps {
  /** The control's id (the row's label points at it). */
  htmlFor: string;
  control: React.ReactNode;
  label: React.ReactNode;
  labelId: string;
  description?: React.ReactNode;
  descriptionId?: string;
  /** Quietens the label (a disabled control inside does this by itself too); the words stay readable. */
  disabled?: boolean;
  /** The control before the text (checkbox, radio) or after it (switch). */
  placement?: 'start' | 'end';
  className?: string;
}

/**
 * A checkbox, radio or switch with its label and an optional description (D-125). The whole row is the target (at
 * least 44 px tall); the control is named by the label and described by the description. Where the control cannot be used
 * it alone looks off: the description is often the reason why, and in the grey of a disabled key nobody could read it.
 */
export function ControlRow({ htmlFor, control, label, labelId, description, descriptionId, disabled, placement = 'start', className }: ControlRowProps) {
  return (
    <label
      htmlFor={htmlFor}
      data-slot="control-row"
      data-disabled={disabled || undefined}
      className={cn(
        'group/row flex min-h-11 cursor-pointer select-none items-start gap-3 py-1.5 data-[disabled]:cursor-not-allowed has-[button:disabled]:cursor-not-allowed',
        placement === 'end' && 'flex-row-reverse justify-between',
        className,
      )}
    >
      <span className="flex shrink-0 items-center">{control}</span>
      <span className="grid min-w-0 gap-0.5 pt-0.5">
        <span id={labelId} className="text-body font-bold leading-snug text-heading group-data-[disabled]/row:text-muted-foreground group-has-[button:disabled]/row:text-muted-foreground">{label}</span>
        {description && (
          <span id={descriptionId} className="text-small font-semibold text-muted-foreground">{description}</span>
        )}
      </span>
    </label>
  );
}
