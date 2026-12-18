import * as React from 'react';
import { Popover as PopoverPrimitive } from 'radix-ui';
import { Command } from 'cmdk';
import { Check, ChevronsUpDown, Search } from 'lucide-react';
import { cn } from '../../lib/cn';
import { useFieldControl } from './field';
import { fieldShellVariants, fieldStatus, StatusIcon } from './input';
import { menuContentClass, menuItemClass } from './select';
import { useControllable } from './utils';

export interface ComboboxOption {
  value: string;
  label: string;
  /** An icon or a small flag before the label. */
  icon?: React.ReactNode;
  /** Items with the same group are listed under that heading. */
  group?: string;
  /** Extra words that should find this option. */
  keywords?: string[];
  disabled?: boolean;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Shown in the trigger before anything is picked. */
  placeholder?: string;
  /** Shown in the search box. */
  searchPlaceholder?: string;
  /** Shown when the search finds nothing. */
  emptyText?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  invalid?: boolean;
  valid?: boolean;
  /** Picking the chosen option again clears it. */
  allowDeselect?: boolean;
  /** Submits the value with a form. */
  name?: string;
  id?: string;
  className?: string;
  /** Classes for the open panel. */
  contentClassName?: string;
  'aria-label'?: string;
  'aria-describedby'?: string;
}

/**
 * A searchable select (D-125): a field-shaped trigger opens a slab panel with a search box and a filtered list (cmdk in
 * a Radix Popover). Groups, icons, disabled items, a friendly empty state. Reads a surrounding Field.
 */
export const Combobox = React.forwardRef<HTMLButtonElement, ComboboxProps>(function Combobox(
  {
    options, value: valueProp, defaultValue = '', onValueChange, placeholder = 'Pick one', searchPlaceholder = 'Search…', emptyText = 'Nothing found.', size = 'md', disabled,
    invalid, valid, allowDeselect = false, name, id, className, contentClassName, 'aria-label': ariaLabel, 'aria-describedby': describedBy,
  },
  ref,
) {
  const field = useFieldControl({ id, disabled, invalid, valid, 'aria-describedby': describedBy });
  const status = fieldStatus({ disabled: field.disabled, invalid: field.invalid, valid: field.valid });
  const [value, setValue] = useControllable(valueProp, defaultValue, onValueChange);
  const [open, setOpen] = React.useState(false);
  const listId = React.useId();
  const selected = options.find((o) => o.value === value);

  const groups = React.useMemo(() => {
    const map = new Map<string, ComboboxOption[]>();
    for (const o of options) {
      const key = o.group ?? '';
      map.set(key, [...(map.get(key) ?? []), o]);
    }
    return [...map.entries()];
  }, [options]);

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          ref={ref}
          type="button"
          role="combobox"
          data-slot="combobox-trigger"
          data-state={open ? 'open' : 'closed'}
          id={field.id}
          disabled={field.disabled}
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-haspopup="listbox"
          aria-label={ariaLabel}
          aria-invalid={field['aria-invalid']}
          aria-describedby={field['aria-describedby']}
          className={cn(
            fieldShellVariants({ size, status }),
            'cursor-pointer text-left font-bold outline-none focus-visible:outline-none disabled:cursor-not-allowed data-[state=open]:border-ring',
            className,
          )}
        >
          <span className={cn('flex min-w-0 flex-1 items-center gap-2 truncate', !selected && 'font-semibold text-muted-foreground')}>
            {selected?.icon}
            <span className="truncate">{selected ? selected.label : placeholder}</span>
          </span>
          <StatusIcon status={status} />
          <ChevronsUpDown aria-hidden strokeWidth={3} className="shrink-0 text-muted-foreground" />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          data-slot="combobox-content"
          align="start"
          sideOffset={6}
          className={cn(menuContentClass, 'w-(--radix-popover-trigger-width) min-w-60 origin-(--radix-popover-content-transform-origin) p-0', contentClassName)}
        >
          <Command loop className="flex max-h-(--radix-popover-content-available-height) flex-col">
            <div className="flex items-center gap-2 border-b-2 border-border px-3">
              <Search aria-hidden strokeWidth={2.75} className="size-5 shrink-0 text-muted-foreground" />
              <Command.Input
                placeholder={searchPlaceholder}
                className="h-12 min-w-0 flex-1 bg-transparent text-body font-bold text-foreground outline-none placeholder:font-semibold placeholder:text-muted-foreground focus-visible:outline-none"
              />
            </div>
            <Command.List id={listId} className="max-h-72 overflow-y-auto overscroll-contain p-1.5">
              <Command.Empty className="grid justify-items-center gap-1 px-4 py-6 text-center text-small font-bold text-muted-foreground">
                <Search aria-hidden className="size-8 text-subtle" strokeWidth={2.5} />
                {emptyText}
              </Command.Empty>
              {groups.map(([group, items]) => (
                <Command.Group
                  key={group || 'all'}
                  heading={group || undefined}
                  className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:font-extrabold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-muted-foreground"
                >
                  {items.map((o) => (
                    <Command.Item
                      key={o.value}
                      value={o.value}
                      keywords={[o.label, ...(o.keywords ?? [])]}
                      disabled={o.disabled}
                      onSelect={(v) => {
                        setValue(allowDeselect && v === value ? '' : v);
                        setOpen(false);
                      }}
                      data-state={o.value === value ? 'checked' : 'unchecked'}
                      className={cn(menuItemClass, 'data-[disabled=true]:cursor-not-allowed data-[disabled=true]:text-disabled-foreground')}
                    >
                      {o.icon}
                      <span className="truncate">{o.label}</span>
                      {o.value === value && (
                        <span className="absolute right-3 flex size-5 items-center justify-center">
                          <Check aria-hidden strokeWidth={3.5} className="text-info-text motion-safe:animate-pop" />
                        </span>
                      )}
                    </Command.Item>
                  ))}
                </Command.Group>
              ))}
            </Command.List>
          </Command>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
      {name && <input type="hidden" name={name} value={value} />}
    </PopoverPrimitive.Root>
  );
});
