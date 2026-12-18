import * as React from 'react';
import { Switch as SwitchPrimitive } from 'radix-ui';
import { Check, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { ControlRow } from './control-row';
import { useFieldControl } from './field';

export interface SwitchProps extends Omit<React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>, 'children'> {
  /** The text beside the switch (the switch sits at the row's end). */
  label?: React.ReactNode;
  description?: React.ReactNode;
  size?: 'md' | 'lg';
  /** Hide the tick / cross on the knob. */
  hideIcons?: boolean;
  /** Put the switch before the label instead of after it. */
  placement?: 'start' | 'end';
  rowClassName?: string;
}

/**
 * A switch (D-125, Radix Switch): an on/off setting that applies at once. A grey track turns blue; the knob springs
 * across and shows a cross when off, a tick when on, so the state is never colour alone.
 */
export const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  { className, rowClassName, label, description, size = 'md', hideIcons = false, placement = 'end', disabled, id, 'aria-describedby': describedBy, ...props },
  ref,
) {
  const base = React.useId();
  const descriptionId = description ? `${base}-description` : undefined;
  const field = useFieldControl({ id, disabled, 'aria-describedby': [describedBy, descriptionId].filter(Boolean).join(' ') || undefined });
  const lg = size === 'lg';
  const control = (
    <SwitchPrimitive.Root
      ref={ref}
      data-slot="switch"
      id={field.id}
      disabled={field.disabled}
      aria-describedby={field['aria-describedby']}
      aria-labelledby={label ? `${base}-label` : props['aria-labelledby']}
      className={cn(
        // the track: an inset groove (a darker top lip), 44 px hit area
        'group/switch relative inline-flex shrink-0 cursor-pointer items-center rounded-full p-1 outline-none transition-colors duration-200 after:absolute after:-inset-y-1.5 after:-inset-x-1',
        'bg-track shadow-[inset_0_2px_0_rgb(0_0_0/0.08)] data-[state=checked]:bg-blue-500 data-[state=checked]:shadow-[inset_0_2px_0_var(--color-blue-600)]',
        'disabled:cursor-not-allowed disabled:bg-disabled disabled:shadow-none disabled:data-[state=checked]:bg-disabled disabled:data-[state=checked]:shadow-none',
        lg ? 'h-10 w-[4.25rem]' : 'h-8 w-14',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          // the knob sits inside the track (4 px all round); its 2 px foot stays inside too, so nothing crosses the edge
          'pointer-events-none grid place-items-center rounded-full bg-white shadow-[0_2px_0_var(--color-grey-300)] transition-[translate,scale] duration-300 ease-spring group-active/switch:scale-x-110 data-[state=checked]:shadow-[0_2px_0_var(--color-blue-700)]',
          // disabled: flat, whatever the state (after the checked rule so it wins)
          'group-disabled/switch:shadow-none group-disabled/switch:data-[state=checked]:shadow-none group-disabled/switch:bg-card',
          lg ? 'size-8 data-[state=checked]:translate-x-7' : 'size-6 data-[state=checked]:translate-x-6',
          '[&_svg]:transition-opacity [&_svg]:duration-150',
        )}
      >
        {!hideIcons && (
          <>
            <X aria-hidden strokeWidth={4} className={cn('col-start-1 row-start-1 text-grey-400 opacity-100 group-disabled/switch:text-disabled-foreground group-data-[state=checked]/switch:opacity-0', lg ? 'size-4' : 'size-3')} />
            <Check aria-hidden strokeWidth={4} className={cn('col-start-1 row-start-1 text-blue-500 opacity-0 group-data-[state=checked]/switch:opacity-100 group-disabled/switch:text-disabled-foreground', lg ? 'size-4' : 'size-3')} />
          </>
        )}
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  );
  if (!label) return control;
  return (
    <ControlRow htmlFor={field.id} control={control} label={label} labelId={`${base}-label`} description={description} descriptionId={descriptionId} disabled={field.disabled} placement={placement} className={rowClassName} />
  );
});
