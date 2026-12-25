import * as React from 'react';
import { Select as SelectPrimitive } from 'radix-ui';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '../../lib/cn';
import { BackCloses } from '../overlays/internal';
import { useFieldControl } from './field';
import { fieldShellVariants, fieldStatus, StatusIcon } from './input';

/** The menu surface shared by Select and Combobox: a slab card that pops in from its trigger. */
export const menuContentClass =
  'relative z-50 overflow-hidden rounded-2xl slab-border bg-card text-foreground data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2';

/** One row in a menu: roomy, rounded, blue when chosen, muted when highlighted, grey and still when disabled. */
export const menuItemClass =
  'relative flex min-h-11 w-full cursor-pointer select-none items-center gap-3 rounded-xl py-2 pl-3 pr-10 text-body font-bold text-foreground outline-none transition-colors data-[highlighted]:bg-muted data-[selected=true]:bg-muted data-[state=checked]:text-info-text [&_svg]:size-5 [&_svg]:shrink-0';

/** A dropdown to pick one value (D-125, Radix Select). Compose with SelectTrigger, SelectContent, SelectItem. */
export const Select = SelectPrimitive.Root;
export const SelectGroup = SelectPrimitive.Group;
export const SelectValue = SelectPrimitive.Value;

export interface SelectTriggerProps extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> {
  size?: 'sm' | 'md' | 'lg';
  invalid?: boolean;
  valid?: boolean;
  /** An icon before the value. */
  leading?: React.ReactNode;
}

/** The closed select: a field-shaped slab with the value and a chevron that turns when open. Reads a surrounding Field. */
export const SelectTrigger = React.forwardRef<HTMLButtonElement, SelectTriggerProps>(function SelectTrigger(
  { className, size = 'md', invalid, valid, disabled, id, leading, children, 'aria-describedby': describedBy, ...props },
  ref,
) {
  const field = useFieldControl({ id, disabled, invalid, valid, 'aria-describedby': describedBy });
  const status = fieldStatus({ disabled: field.disabled, invalid: field.invalid, valid: field.valid });
  return (
    <SelectPrimitive.Trigger
      ref={ref}
      data-slot="select-trigger"
      id={field.id}
      disabled={field.disabled}
      aria-invalid={field['aria-invalid']}
      aria-describedby={field['aria-describedby']}
      className={cn(
        fieldShellVariants({ size, status }),
        'group/trigger cursor-pointer text-left font-bold outline-none focus-visible:outline-none data-[state=open]:border-ring data-[placeholder]:font-semibold data-[placeholder]:text-muted-foreground disabled:cursor-not-allowed',
        className,
      )}
      {...props}
    >
      {leading && <span className="flex shrink-0 items-center text-muted-foreground">{leading}</span>}
      <span data-slot="select-value" className="flex min-w-0 flex-1 items-center gap-2 truncate [&_svg]:text-muted-foreground">{children}</span>
      <StatusIcon status={status} />
      <SelectPrimitive.Icon asChild>
        <ChevronDown aria-hidden strokeWidth={3} className="shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-data-[state=open]/trigger:rotate-180" />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
});

/** The open list: a slab card under the trigger, at least as wide as it, scrolling with chevrons when long. */
export const SelectContent = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>>(function SelectContent(
  { className, children, position = 'popper', sideOffset = 6, ...props },
  ref,
) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={ref}
        data-slot="select-content"
        position={position}
        sideOffset={sideOffset}
        className={cn(
          menuContentClass,
          'max-h-(--radix-select-content-available-height) origin-(--radix-select-content-transform-origin)',
          position === 'popper' && 'min-w-(--radix-select-trigger-width)',
          className,
        )}
        {...props}
      >
        <BackCloses />
        <SelectPrimitive.ScrollUpButton className="flex h-7 items-center justify-center text-muted-foreground"><ChevronUp aria-hidden className="size-5" /></SelectPrimitive.ScrollUpButton>
        <SelectPrimitive.Viewport className={cn('p-1.5', position === 'popper' && 'w-full min-w-(--radix-select-trigger-width)')}>{children}</SelectPrimitive.Viewport>
        <SelectPrimitive.ScrollDownButton className="flex h-7 items-center justify-center text-muted-foreground"><ChevronDown aria-hidden className="size-5" /></SelectPrimitive.ScrollDownButton>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
});

/** A small heading over a group of items. */
export function SelectLabel({ className, ...props }: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>) {
  return <SelectPrimitive.Label data-slot="select-label" className={cn('px-3 pb-1 pt-2 text-caption font-extrabold uppercase tracking-[0.08em] text-muted-foreground', className)} {...props} />;
}

export interface SelectItemProps extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item> {
  /** An icon or a small flag before the text (it shows in the trigger too). */
  icon?: React.ReactNode;
  /** A second, quieter line (not shown in the trigger). */
  description?: React.ReactNode;
}

/** One choice: text (and an icon) with a tick when chosen. */
export const SelectItem = React.forwardRef<HTMLDivElement, SelectItemProps>(function SelectItem({ className, icon, description, children, ...props }, ref) {
  return (
    <SelectPrimitive.Item ref={ref} data-slot="select-item" className={cn(menuItemClass, 'data-[disabled]:cursor-not-allowed data-[disabled]:text-disabled-foreground', className)} {...props}>
      <SelectPrimitive.ItemText asChild>
        <span className="flex min-w-0 items-center gap-2.5">
          {icon}
          <span className="truncate">{children}</span>
        </span>
      </SelectPrimitive.ItemText>
      {description && <span className="ml-auto text-caption font-semibold text-muted-foreground">{description}</span>}
      <span className="absolute right-3 flex size-5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Check aria-hidden strokeWidth={3.5} className="text-info-text motion-safe:animate-pop" />
        </SelectPrimitive.ItemIndicator>
      </span>
    </SelectPrimitive.Item>
  );
});

/** A thin line between groups. */
export function SelectSeparator({ className, ...props }: React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>) {
  return <SelectPrimitive.Separator data-slot="select-separator" className={cn('mx-2 my-1.5 h-0.5 rounded-full bg-border', className)} {...props} />;
}
