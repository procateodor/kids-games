import * as React from 'react';
import { Drawer as DrawerPrimitive } from 'vaul';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { closeKeyClass, useMediaQuery } from './internal';

/**
 * Sheet (D-125): a panel that slides in from an edge, on vaul. `side="auto"` (the default) slides up from the bottom on
 * phones (with a grab handle, drag down to close) and in from the right on tablets and laptops (≥ 768 px). Use it for
 * settings, a lesson's tips, a parent's filters: anything longer than a dialog.
 */
type SheetDirection = 'bottom' | 'right' | 'left' | 'top';
type SheetSide = SheetDirection | 'auto';

const SheetContext = React.createContext<SheetDirection>('bottom');

export type SheetProps = Omit<React.ComponentProps<typeof DrawerPrimitive.Root>, 'direction'> & {
  /** Which edge it comes from; `auto` is bottom below 768 px and right above. */
  side?: SheetSide;
};

export function Sheet({ side = 'auto', ...props }: SheetProps) {
  const wide = useMediaQuery('(min-width: 768px)');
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

/** The sheet's look, shared by the live sheet and the static preview. */
const sheetPanelClass = 'flex flex-col gap-4 border-card-edge bg-card p-5 pt-3 text-foreground outline-none';

/** The grab handle on a bottom sheet. */
function SheetHandle() {
  return <div aria-hidden data-slot="sheet-handle" className="mx-auto mb-3 mt-3 h-1.5 w-12 shrink-0 rounded-full bg-border-strong" />;
}

export interface SheetContentProps extends React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Content> {
  showClose?: boolean;
  closeLabel?: string;
}

/** The sliding panel over a backdrop. */
export const SheetContent = React.forwardRef<HTMLDivElement, SheetContentProps>(function SheetContent(
  { className, children, showClose = true, closeLabel = 'Închide', ...props },
  ref,
) {
  const direction = React.useContext(SheetContext);
  return (
    <DrawerPrimitive.Portal>
      <DrawerPrimitive.Overlay data-slot="sheet-overlay" className="fixed inset-0 z-50 bg-overlay" />
      <DrawerPrimitive.Content ref={ref} data-slot="sheet-content" data-side={direction}
        className={cn('fixed z-50', sheetPanelClass, panelBySide[direction], direction !== 'bottom' && 'pt-5', className)} {...props}>
        {direction === 'bottom' && <SheetHandle />}
        {children}
        {showClose && (
          <DrawerPrimitive.Close data-slot="sheet-close" aria-label={closeLabel} className={cn(closeKeyClass, 'absolute right-3', direction === 'bottom' ? 'top-4' : 'top-3')}>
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
          className={cn('relative', sheetPanelClass, side === 'bottom' ? 'w-full rounded-t-3xl border-x-2 border-t-2' : 'h-full w-80 rounded-l-3xl border-y-2 border-l-2 pt-5', className)} {...props}>
          {side === 'bottom' && <SheetHandle />}
          {children}
        </div>
      </SheetContext.Provider>
    </DrawerPrimitive.Root>
  );
}

export function SheetHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="sheet-header" className={cn('grid gap-1 pr-12', className)} {...props} />;
}
export const SheetTitle = React.forwardRef<HTMLHeadingElement, React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Title>>(function SheetTitle({ className, ...props }, ref) {
  return <DrawerPrimitive.Title ref={ref} data-slot="sheet-title" className={cn('text-h2 font-black tracking-tight text-heading', className)} {...props} />;
});
export const SheetDescription = React.forwardRef<HTMLParagraphElement, React.ComponentPropsWithoutRef<typeof DrawerPrimitive.Description>>(function SheetDescription({ className, ...props }, ref) {
  return <DrawerPrimitive.Description ref={ref} data-slot="sheet-description" className={cn('text-small text-muted-foreground', className)} {...props} />;
});
/** The scrolling middle. */
export function SheetBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="sheet-body" className={cn('-mx-1 min-h-0 flex-1 overflow-y-auto px-1', className)} {...props} />;
}
/** Stacked full-width keys at the bottom. */
export function SheetFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="sheet-footer" className={cn('mt-auto grid gap-3 pb-[env(safe-area-inset-bottom)] [&>*]:w-full', className)} {...props} />;
}
