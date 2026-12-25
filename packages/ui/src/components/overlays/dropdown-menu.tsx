import * as React from 'react';
import { DropdownMenu as MenuPrimitive } from 'radix-ui';
import { Check, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/cn';
import { checkboxBoxVariants } from '../forms/checkbox';
import { BackCloses, composeRefs, floatingMotion, useMediaQuery } from './internal';
import { ARROW_CLEAR, FloatingArrow } from './popover';

/**
 * DropdownMenu (D-125): a list of actions under a trigger (a profile's menu, a game card's "more"). Roomy 44 px rows
 * with an icon, an optional shortcut, checkbox and radio rows, labelled groups, separators, sub-menus, disabled rows and
 * a `danger` row for destructive actions. Arrow keys move, typing jumps, Escape closes. `portal={false}` renders in place.
 */
const StaticMenu = React.createContext<{ radio?: string } | null>(null);

export const DropdownMenu = MenuPrimitive.Root;
export const DropdownMenuTrigger = MenuPrimitive.Trigger;
export const DropdownMenuGroup = MenuPrimitive.Group;
export const DropdownMenuSub = MenuPrimitive.Sub;
/** A radio group; inside DropdownMenuStatic it only passes its value down to its rows. */
export function DropdownMenuRadioGroup(props: React.ComponentProps<typeof MenuPrimitive.RadioGroup>) {
  const still = React.useContext(StaticMenu);
  if (still) return <StaticMenu.Provider value={{ radio: props.value }}><div role="group">{props.children}</div></StaticMenu.Provider>;
  return <MenuPrimitive.RadioGroup {...props} />;
}

const surface = 'z-50 min-w-56 overflow-hidden rounded-2xl border-2 border-border bg-card p-1.5 text-foreground outline-none';
const row =
  'relative flex min-h-11 cursor-pointer select-none items-center gap-3 rounded-xl px-3 py-2 text-small font-bold outline-none transition-colors duration-100 ' +
  'data-[highlighted]:bg-muted data-[highlighted]:text-heading data-[disabled]:pointer-events-none data-[disabled]:text-disabled-foreground ' +
  '[&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-muted-foreground data-[disabled]:[&_svg]:text-disabled-foreground';

/**
 * Inside DropdownMenuStatic the menu's parts render as plain rows: a preview with the menu's exact look that is not a
 * live overlay (an always-open Radix layer would swallow Escape and outside clicks meant for real dialogs and selects).
 */
const staticRow = 'hover:bg-muted hover:text-heading aria-disabled:hover:bg-transparent';

export function DropdownMenuStatic({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <StaticMenu.Provider value={{}}>
      <div role="menu" data-slot="dropdown-menu-content" data-static="" className={cn(surface, 'relative z-auto', className)} {...props}>{children}</div>
    </StaticMenu.Provider>
  );
}

export interface DropdownMenuContentProps extends React.ComponentPropsWithoutRef<typeof MenuPrimitive.Content> {
  /** Portal to the body (default true); false renders in place. */
  portal?: boolean;
  /** Move focus into the menu when it opens (default true); false for a menu shown open in a preview. */
  focusOnOpen?: boolean;
  /** Point at the trigger with the floating cards' arrow (default false), for a menu that stands for a card (Settings). */
  arrow?: boolean;
}

/** Radix keeps `onOpenAutoFocus` off the menu's public props but honours it; this is how a preview opts out. */
const noOpenFocus = { onOpenAutoFocus: (e: Event) => e.preventDefault() } as Record<string, unknown>;

export const DropdownMenuContent = React.forwardRef<HTMLDivElement, DropdownMenuContentProps>(function DropdownMenuContent(
  { className, sideOffset = 8, portal = true, focusOnOpen = true, arrow = false, children, ...props },
  ref,
) {
  const content = (
    <MenuPrimitive.Content ref={ref} data-slot="dropdown-menu-content" sideOffset={sideOffset} arrowPadding={arrow ? ARROW_CLEAR : undefined}
      className={cn(surface, floatingMotion, arrow && 'overflow-visible', className)} {...(focusOnOpen ? undefined : noOpenFocus)} {...props}>
      <BackCloses />
      {children}
      {arrow && <FloatingArrow as={MenuPrimitive.Arrow} />}
    </MenuPrimitive.Content>
  );
  return portal ? <MenuPrimitive.Portal>{content}</MenuPrimitive.Portal> : content;
});

export interface DropdownMenuItemProps extends React.ComponentPropsWithoutRef<typeof MenuPrimitive.Item> {
  /** `danger` paints a destructive row red (keep its icon too). */
  variant?: 'default' | 'danger';
  /** Indent to line up with checkbox and radio rows. */
  inset?: boolean;
}

export const DropdownMenuItem = React.forwardRef<HTMLDivElement, DropdownMenuItemProps>(function DropdownMenuItem(
  { className, variant = 'default', inset, ...props },
  ref,
) {
  const still = React.useContext(StaticMenu);
  const look = cn(row, inset && 'pl-11', variant === 'danger' && 'text-danger-text data-[highlighted]:bg-danger-soft data-[highlighted]:text-danger-text [&_svg]:text-danger-text', className);
  if (still) {
    return (
      <div ref={ref} role="menuitem" data-slot="dropdown-menu-item" data-variant={variant} aria-disabled={props.disabled || undefined} data-disabled={props.disabled ? '' : undefined}
        className={cn(look, staticRow, variant === 'danger' && 'hover:bg-danger-soft hover:text-danger-text')}>{props.children}</div>
    );
  }
  return (
    <MenuPrimitive.Item ref={ref} data-slot="dropdown-menu-item" data-variant={variant}
      className={cn(row, inset && 'pl-11', variant === 'danger' && 'text-danger-text data-[highlighted]:bg-danger-soft data-[highlighted]:text-danger-text [&_svg]:text-danger-text', className)}
      {...props} />
  );
});

export const DropdownMenuCheckboxItem = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof MenuPrimitive.CheckboxItem>>(
  function DropdownMenuCheckboxItem({ className, children, checked, ...props }, ref) {
    // the same tick box as the form Checkbox (a small slab, blue when ticked), drawn inside the menu row
    const state = checked === 'indeterminate' ? 'indeterminate' : checked ? 'checked' : 'unchecked';
    const box = cn(checkboxBoxVariants({ size: 'md' }), 'pointer-events-none absolute left-2.5 size-6 rounded-[calc(var(--radius-sm)-1px)] after:hidden in-data-disabled:border-disabled in-data-disabled:bg-disabled');
    if (React.useContext(StaticMenu)) {
      return (
        <div ref={ref} role="menuitemcheckbox" aria-checked={checked === 'indeterminate' ? 'mixed' : !!checked} data-slot="dropdown-menu-checkbox-item" data-state={state} className={cn(row, staticRow, 'pl-11', className)}>
          <span data-state={state} aria-hidden className={box}>{checked === true && <Check className="size-4! stroke-[4] text-white!" aria-hidden />}</span>
          {children}
        </div>
      );
    }
    return (
      <MenuPrimitive.CheckboxItem ref={ref} data-slot="dropdown-menu-checkbox-item" checked={checked} className={cn(row, 'pl-11', className)} {...props}>
        <span data-state={state} aria-hidden
          className={cn(checkboxBoxVariants({ size: 'md' }), 'pointer-events-none absolute left-2.5 size-6 rounded-[calc(var(--radius-sm)-1px)] after:hidden in-data-disabled:border-disabled in-data-disabled:bg-disabled')}>
          <MenuPrimitive.ItemIndicator>
            <Check className="size-4! stroke-[4] text-white! animate-pop" aria-hidden />
          </MenuPrimitive.ItemIndicator>
        </span>
        {children}
      </MenuPrimitive.CheckboxItem>
    );
  },
);

export const DropdownMenuRadioItem = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof MenuPrimitive.RadioItem>>(
  function DropdownMenuRadioItem({ className, children, ...props }, ref) {
    const still = React.useContext(StaticMenu);
    if (still) {
      const on = still.radio === props.value;
      return (
        <div ref={ref} role="menuitemradio" aria-checked={on} data-slot="dropdown-menu-radio-item" data-state={on ? 'checked' : 'unchecked'} className={cn(row, staticRow, 'pl-11', className)}>
          <span className="absolute left-3 grid size-5 place-items-center rounded-full border-2 border-border-strong bg-card in-data-[state=checked]:border-blue-500">
            {on && <span className="block size-2.5 rounded-full bg-blue-500" />}
          </span>
          {children}
        </div>
      );
    }
    return (
      <MenuPrimitive.RadioItem ref={ref} data-slot="dropdown-menu-radio-item" className={cn(row, 'pl-11', className)} {...props}>
        <span className="absolute left-3 grid size-5 place-items-center rounded-full border-2 border-border-strong bg-card in-data-[state=checked]:border-blue-500">
          <MenuPrimitive.ItemIndicator>
            <span className="block size-2.5 rounded-full bg-blue-500 animate-pop" />
          </MenuPrimitive.ItemIndicator>
        </span>
        {children}
      </MenuPrimitive.RadioItem>
    );
  },
);

/** A small uppercase heading over a group of rows. */
export const DropdownMenuLabel = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof MenuPrimitive.Label> & { inset?: boolean }>(
  function DropdownMenuLabel({ className, inset, ...props }, ref) {
    return <MenuPrimitive.Label ref={ref} data-slot="dropdown-menu-label" className={cn('px-3 pb-1 pt-2 text-caption font-extrabold uppercase tracking-[0.08em] text-subtle', inset && 'pl-11', className)} {...props} />;
  },
);

export const DropdownMenuSeparator = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof MenuPrimitive.Separator>>(
  function DropdownMenuSeparator({ className, ...props }, ref) {
    return <MenuPrimitive.Separator ref={ref} data-slot="dropdown-menu-separator" className={cn('-mx-1.5 my-1.5 h-0.5 bg-border', className)} {...props} />;
  },
);

/** A keyboard hint at the end of a row (visual only; the menu itself does not bind it). */
export function DropdownMenuShortcut({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span data-slot="dropdown-menu-shortcut" className={cn('ml-auto pl-4 text-caption font-extrabold tracking-[0.08em] text-subtle', className)} {...props} />;
}

export const DropdownMenuSubTrigger = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof MenuPrimitive.SubTrigger> & { inset?: boolean }>(
  function DropdownMenuSubTrigger({ className, inset, children, ...props }, ref) {
    return (
      <MenuPrimitive.SubTrigger ref={ref} data-slot="dropdown-menu-sub-trigger" className={cn(row, 'data-[state=open]:bg-muted', inset && 'pl-11', className)} {...props}>
        {children}
        <ChevronRight className="ml-auto size-4!" aria-hidden />
      </MenuPrimitive.SubTrigger>
    );
  },
);

/** How much of the parent menu stays in sight beside a sub-menu stacked over it on a phone. */
const STACK_PEEK = 12;

/**
 * A sub-menu opens beside its row; on a phone, where there is no room beside, it stacks over its parent menu (inset by
 * a sliver, from the row down), so it never runs off the screen. Radix keeps `side` off sub-menus, so this moves it
 * back over the parent with a negative offset measured from the parent menu, found through the row that opened it.
 */
export const DropdownMenuSubContent = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof MenuPrimitive.SubContent>>(
  function DropdownMenuSubContent({ className, sideOffset, ...props }, ref) {
    const narrow = useMediaQuery('(max-width: 639px)');
    const [stack, setStack] = React.useState<number>();
    const measure = React.useCallback((node: HTMLDivElement | null) => {
      if (!node || !narrow) return;
      const row = document.getElementById(node.getAttribute('aria-labelledby') ?? '');
      const parent = row?.closest<HTMLElement>('[role=menu]');
      if (parent) setStack(-(parent.offsetWidth - STACK_PEEK));
    }, [narrow]);
    return (
      <MenuPrimitive.Portal>
        <MenuPrimitive.SubContent ref={composeRefs(ref, measure)} data-slot="dropdown-menu-sub-content" sideOffset={narrow ? (stack ?? sideOffset) : sideOffset}
          className={cn(surface, floatingMotion, 'min-w-44 max-w-[calc(100vw-1rem)]', className)} {...props} />
      </MenuPrimitive.Portal>
    );
  },
);
