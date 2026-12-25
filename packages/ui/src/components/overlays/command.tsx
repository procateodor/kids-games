import * as React from 'react';
import { Command as CommandPrimitive } from 'cmdk';
import { Search } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './dialog';
import { Kbd } from './kbd';

/**
 * cmdk keeps the selected row in view with `scrollIntoView`, which also scrolls the page: an inline palette would pull
 * the page to itself on load and on every arrow key. Rows and group headings scroll only their own list instead.
 */
function scrollInListOnly(el: HTMLElement | null) {
  if (!el) return;
  el.scrollIntoView = () => {
    const list = el.closest<HTMLElement>('[cmdk-list]');
    if (!list) return;
    const row = el.getBoundingClientRect();
    const box = list.getBoundingClientRect();
    if (row.top < box.top) list.scrollTop -= box.top - row.top;
    else if (row.bottom > box.bottom) list.scrollTop += row.bottom - box.bottom;
  };
}
function setRef<T>(ref: React.ForwardedRef<T>, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}

/**
 * Command palette (D-125), on cmdk: a search field over grouped, filterable rows with icons and shortcuts, an empty state
 * and a footer of keyboard hints. Inline as a searchable list, or in a dialog (`CommandDialog`, e.g. on ⌘K) for grown-ups
 * and teachers who want to jump to a game, a class or a setting.
 */
export const Command = React.forwardRef<React.ElementRef<typeof CommandPrimitive>, React.ComponentPropsWithoutRef<typeof CommandPrimitive>>(
  function Command({ className, ...props }, ref) {
    return <CommandPrimitive ref={ref} data-slot="command" className={cn('flex size-full flex-col overflow-hidden rounded-3xl bg-card text-foreground', className)} {...props} />;
  },
);

export const CommandInput = React.forwardRef<React.ElementRef<typeof CommandPrimitive.Input>, React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input>>(
  function CommandInput({ className, ...props }, ref) {
    return (
      <div data-slot="command-input-wrapper" className="flex items-center gap-3 border-b-2 border-border px-5">
        <Search className="size-5 shrink-0 stroke-[3] text-subtle" aria-hidden />
        <CommandPrimitive.Input ref={ref} data-slot="command-input"
          className={cn('h-14 w-full min-w-0 bg-transparent text-body font-bold text-heading outline-none placeholder:font-semibold placeholder:text-subtle disabled:cursor-not-allowed', className)}
          {...props} />
      </div>
    );
  },
);

export const CommandList = React.forwardRef<React.ElementRef<typeof CommandPrimitive.List>, React.ComponentPropsWithoutRef<typeof CommandPrimitive.List>>(
  function CommandList({ className, ...props }, ref) {
    return <CommandPrimitive.List ref={ref} data-slot="command-list" // the list fills the palette and its sizer is a column, so an empty state can sit in the middle of the box
      className={cn('flex max-h-80 min-h-0 flex-1 flex-col scroll-py-2 overflow-y-auto overflow-x-hidden p-2 [&>[cmdk-list-sizer]]:flex [&>[cmdk-list-sizer]]:flex-1 [&>[cmdk-list-sizer]]:flex-col', className)} {...props} />;
  },
);

/** Shown when nothing matches: an icon (or drawing), a line, maybe a hint. */
export const CommandEmpty = React.forwardRef<React.ElementRef<typeof CommandPrimitive.Empty>, React.ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>>(
  function CommandEmpty({ className, ...props }, ref) {
    return <CommandPrimitive.Empty ref={ref} data-slot="command-empty" className={cn('my-auto grid justify-items-center gap-2 px-4 py-10 text-center text-small font-bold text-muted-foreground [&_svg]:size-10 [&_svg]:text-subtle', className)} {...props} />;
  },
);

export const CommandGroup = React.forwardRef<React.ElementRef<typeof CommandPrimitive.Group>, React.ComponentPropsWithoutRef<typeof CommandPrimitive.Group>>(
  function CommandGroup({ className, ...props }, ref) {
    const groupRef = React.useCallback((el: HTMLDivElement | null) => {
      scrollInListOnly(el?.querySelector<HTMLElement>('[cmdk-group-heading]') ?? null);
      setRef(ref, el);
    }, [ref]);
    return (
      <CommandPrimitive.Group ref={groupRef} data-slot="command-group"
        className={cn('[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:font-extrabold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-subtle', className)}
        {...props} />
    );
  },
);

export const CommandSeparator = React.forwardRef<React.ElementRef<typeof CommandPrimitive.Separator>, React.ComponentPropsWithoutRef<typeof CommandPrimitive.Separator>>(
  function CommandSeparator({ className, ...props }, ref) {
    return <CommandPrimitive.Separator ref={ref} data-slot="command-separator" className={cn('-mx-2 my-2 h-0.5 bg-border', className)} {...props} />;
  },
);

/** A row: icon, label, optional shortcut. The keyboard-selected row is tinted blue. */
export const CommandItem = React.forwardRef<React.ElementRef<typeof CommandPrimitive.Item>, React.ComponentPropsWithoutRef<typeof CommandPrimitive.Item>>(
  function CommandItem({ className, ...props }, ref) {
    const itemRef = React.useCallback((el: HTMLDivElement | null) => {
      scrollInListOnly(el);
      setRef(ref, el);
    }, [ref]);
    return (
      <CommandPrimitive.Item ref={itemRef} data-slot="command-item"
        className={cn(
          'relative flex min-h-12 cursor-pointer select-none items-center gap-3 rounded-xl border-2 border-transparent px-3 text-small font-bold outline-none transition-colors duration-100',
          'data-[selected=true]:border-blue-300 data-[selected=true]:bg-info-soft data-[selected=true]:text-heading data-[selected=true]:[&>svg]:text-link dark:data-[selected=true]:border-blue-600',
          'data-[disabled=true]:pointer-events-none data-[disabled=true]:text-disabled-foreground',
          '[&_svg]:pointer-events-none [&_svg]:size-5 [&_svg]:shrink-0',
          className,
        )}
        {...props} />
    );
  },
);

/** A keyboard hint at the end of a row. */
export function CommandShortcut({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span data-slot="command-shortcut" className={cn('ml-auto flex gap-1', className)} {...props} />;
}

/** The footer of keyboard hints: move, choose, close. Labels are props for translation (the caps themselves are only seen). */
export function CommandFooter({ className, move = 'navighează', choose = 'alege', close = 'închide', ...props }: React.HTMLAttributes<HTMLDivElement> & { move?: string; choose?: string; close?: string }) {
  return (
    <div data-slot="command-footer" className={cn('flex flex-wrap items-center gap-x-5 gap-y-2 border-t-2 border-border bg-muted px-5 py-3 text-caption font-bold text-muted-foreground', className)} {...props}>
      <span className="flex items-center gap-1.5"><Kbd aria-hidden>↑</Kbd><Kbd aria-hidden>↓</Kbd>{move}</span>
      <span className="flex items-center gap-1.5"><Kbd aria-hidden>↵</Kbd>{choose}</span>
      <span className="flex items-center gap-1.5"><Kbd aria-hidden>esc</Kbd>{close}</span>
    </div>
  );
}

export interface CommandDialogProps extends React.ComponentProps<typeof Dialog> {
  /** The dialog's accessible title (visually hidden). */
  title?: string;
  description?: string;
  className?: string;
  /** cmdk's own filtering options pass through. */
  commandProps?: React.ComponentPropsWithoutRef<typeof CommandPrimitive>;
}

/** The palette in a dialog: no X (Escape closes), the search field focused on open. */
export function CommandDialog({ title = 'Caută', description = 'Caută un joc, o lecție sau o setare', className, commandProps, children, ...props }: CommandDialogProps) {
  return (
    <Dialog {...props}>
      <DialogContent size="lg" showClose={false} focusPanel={false}
        className={cn('top-[12dvh] translate-y-0 gap-0 overflow-hidden p-0 sm:p-0', className)}>
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">{description}</DialogDescription>
        <Command loop label={title} {...commandProps}>{children}</Command>
      </DialogContent>
    </Dialog>
  );
}
