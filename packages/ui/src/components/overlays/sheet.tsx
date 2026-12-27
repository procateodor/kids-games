import * as React from 'react';
import { Drawer as DrawerPrimitive } from 'vaul';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { BackCloses, OpenerMark, closeKeyClass, composeRefs, useMediaQuery, useOpener } from './internal';

/**
 * Sheet (D-125): a panel that slides in from an edge, on vaul. `side="auto"` (the default) slides up from the bottom on
 * phones (with a grab handle, drag down to close) and in from the right on tablets and laptops (≥ 768 px), and on a
 * phone held sideways (under 520 px tall, D-176): there a sheet from the bottom showed one row between its title and its
 * keys. Use it for settings, a lesson's tips, a parent's filters: anything longer than a dialog.
 */
type SheetDirection = 'bottom' | 'right' | 'left' | 'top';
type SheetSide = SheetDirection | 'auto';

const SheetContext = React.createContext<SheetDirection>('bottom');

export type SheetProps = Omit<React.ComponentProps<typeof DrawerPrimitive.Root>, 'direction'> & {
  /** Which edge it comes from; `auto` is bottom below 768 px and right above (and on a short landscape screen). */
  side?: SheetSide;
};

export function Sheet({ side = 'auto', ...props }: SheetProps) {
  const wide = useMediaQuery('(min-width: 768px), (max-height: 520px) and (orientation: landscape)');
  const direction: SheetDirection = side === 'auto' ? (wide ? 'right' : 'bottom') : side;
  return (
    <SheetContext.Provider value={direction}>
      <DrawerPrimitive.Root direction={direction} {...(props as React.ComponentProps<typeof DrawerPrimitive.Root>)} />
    </SheetContext.Provider>
  );
}
export const SheetTrigger = DrawerPrimitive.Trigger;
export const SheetClose = DrawerPrimitive.Close;

const panelBySide: Record<SheetDirection, string> = {
  bottom: 'inset-x-0 bottom-0 mt-24 max-h-[88dvh] rounded-t-3xl border-x-2 border-t-2',
  top: 'inset-x-0 top-0 mb-24 max-h-[88dvh] rounded-b-3xl border-x-2 border-b-4',
  right: 'inset-y-0 right-0 w-[min(26rem,calc(100%-2.5rem))] rounded-l-3xl border-y-2 border-l-2',
  left: 'inset-y-0 left-0 w-[min(26rem,calc(100%-2.5rem))] rounded-r-3xl border-y-2 border-r-2',
};

/**
 * How the panel arrives and leaves: it slides from its own edge (vaul's stylesheet, which would do this, is not loaded:
 * the library ships no third-party CSS), a little slower in than out. The open animation does not hold its last frame,
 * so dragging a bottom sheet down still moves it.
 */
const IN = 'data-[state=open]:animate-in data-[state=open]:duration-300 data-[state=open]:ease-out';
const OUT = 'data-[state=closed]:animate-out data-[state=closed]:duration-200 data-[state=closed]:ease-in';
const motionBySide: Record<SheetDirection, string> = {
  bottom: `${IN} ${OUT} data-[state=open]:slide-in-from-bottom data-[state=closed]:slide-out-to-bottom`,
  top: `${IN} ${OUT} data-[state=open]:slide-in-from-top data-[state=closed]:slide-out-to-top`,
  right: `${IN} ${OUT} data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right`,
  left: `${IN} ${OUT} data-[state=open]:slide-in-from-left data-[state=closed]:slide-out-to-left`,
};
const overlayMotion = 'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-200';

/** The sheet's look, shared by the live sheet and the static preview. */
const sheetPanelClass = 'flex flex-col gap-4 border-card-edge bg-card p-5 pt-3 text-foreground outline-none';

/** On a phone the head is one row: the handle lies in the panel's own top edge, the title and the way out side by side under it. */
const HEAD_BOTTOM = 'gap-3 pt-[1.375rem]';

/** The grab handle on a bottom sheet. */
function SheetHandle() {
  return <div aria-hidden data-slot="sheet-handle" className="absolute inset-x-0 top-2 mx-auto h-1.5 w-12 rounded-full bg-border-strong" />;
}

export interface SheetContentProps extends React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Content> {
  showClose?: boolean;
  closeLabel?: string;
}

/** The sliding panel over a backdrop. */
export const SheetContent = React.forwardRef<HTMLDivElement, SheetContentProps>(function SheetContent(
  { className, children, showClose = true, closeLabel = 'Închide', onOpenAutoFocus, onCloseAutoFocus, ...props },
  ref,
) {
  const local = React.useRef<HTMLDivElement>(null);
  const { opener, restore } = useOpener(onCloseAutoFocus);
  const direction = React.useContext(SheetContext);
  return (
    <DrawerPrimitive.Portal>
      <DrawerPrimitive.Overlay data-slot="sheet-overlay" className={cn('fixed inset-0 z-50 bg-overlay', overlayMotion)} />
      <DrawerPrimitive.Content ref={composeRefs(ref, local)} data-slot="sheet-content" data-side={direction}
        onOpenAutoFocus={(e) => {
          onOpenAutoFocus?.(e);
          if (e.defaultPrevented) return;
          // the panel itself, as a dialog's: vaul leaves the focus on the page behind, so a screen reader was not told the
          // sheet had opened and Tab started from nowhere
          e.preventDefault();
          local.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={restore}
        className={cn('fixed z-50', sheetPanelClass, panelBySide[direction], motionBySide[direction], direction === 'bottom' ? HEAD_BOTTOM : 'pt-5', className)} {...props}>
        <OpenerMark openerRef={opener} />
        <BackCloses />
        {direction === 'bottom' && <SheetHandle />}
        {children}
        {showClose && (
          <DrawerPrimitive.Close data-slot="sheet-close" aria-label={closeLabel} className={cn(closeKeyClass, 'absolute top-3 right-3')}>
            <X aria-hidden />
          </DrawerPrimitive.Close>
        )}
      </DrawerPrimitive.Content>
    </DrawerPrimitive.Portal>
  );
});

/** A sheet drawn in place, open and still: for docs and previews. `side` picks the bottom or the side look. */
export function SheetStatic({ className, side = 'bottom', children, ...props }: React.HTMLAttributes<HTMLDivElement> & { side?: 'bottom' | 'right' }) {
  return (
    <DrawerPrimitive.Root open={false} direction={side}>
      <SheetContext.Provider value={side}>
        <div data-slot="sheet-content" data-static="" data-side={side}
          className={cn('relative', sheetPanelClass, side === 'bottom' ? `w-full rounded-t-3xl border-x-2 border-t-2 ${HEAD_BOTTOM}` : 'h-full w-80 rounded-l-3xl border-y-2 border-l-2 pt-5', className)} {...props}>
          {side === 'bottom' && <SheetHandle />}
          {children}
        </div>
      </SheetContext.Provider>
    </DrawerPrimitive.Root>
  );
}

export function SheetHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  // (from the bottom, what is said under the title stands beside it while there is room)
  const beside = React.useContext(SheetContext) === 'bottom';
  return <div data-slot="sheet-header" className={cn('pr-12', beside ? 'flex flex-wrap items-baseline gap-x-2.5' : 'grid gap-1', className)} {...props} />;
}
export const SheetTitle = React.forwardRef<HTMLHeadingElement, React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Title>>(function SheetTitle({ className, ...props }, ref) {
  return <DrawerPrimitive.Title ref={ref} data-slot="sheet-title" className={cn('text-h2 font-black tracking-tight text-heading', className)} {...props} />;
});
export const SheetDescription = React.forwardRef<HTMLParagraphElement, React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Description>>(function SheetDescription({ className, ...props }, ref) {
  return <DrawerPrimitive.Description ref={ref} data-slot="sheet-description" className={cn('text-small text-muted-foreground', className)} {...props} />;
});
/**
 * The scrolling middle. It reaches into the panel's right padding (and pads itself back), so its scrollbar runs in that
 * margin, clear of the cards' edges, and the content keeps its width whether the bar shows or not.
 * `last`: no keys stand under it, so what scrolls runs down to the panel's edge (it was cut in mid-air, a strip above it).
 */
export function SheetBody({ className, last, ...props }: React.HTMLAttributes<HTMLDivElement> & { last?: boolean }) {
  return <div data-slot="sheet-body" className={cn('-ml-1 -mr-4 min-h-0 flex-1 overflow-y-auto pl-1 pr-4 [scrollbar-width:thin]', last && '-mb-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]', className)} {...props} />;
}
/** Stacked full-width keys at the bottom. */
export function SheetFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="sheet-footer" className={cn('mt-auto grid gap-3 pb-[env(safe-area-inset-bottom)] [&>*]:w-full', className)} {...props} />;
}
