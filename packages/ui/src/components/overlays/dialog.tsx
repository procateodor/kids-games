import * as React from 'react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { BackCloses, OpenerMark, closeKeyClass, composeRefs, useOpener } from './internal';

/**
 * Dialog (D-125): a slab panel over a dimmed page, with a big friendly title, an optional illustration on top, a body
 * that scrolls when long, and stacked full-width action keys. Opens with a springy pop, closes quickly. On open the
 * panel itself takes focus (no button is focused for the child); Escape and the X close it.
 */
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export const DialogPortal = DialogPrimitive.Portal;

/** The dimmed backdrop (`bg-overlay`), fading in and out. */
export const DialogOverlay = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>>(
  function DialogOverlay({ className, ...props }, ref) {
    return (
      <DialogPrimitive.Overlay ref={ref} data-slot="dialog-overlay"
        className={cn('fixed inset-0 z-50 bg-overlay data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-150', className)}
        {...props} />
    );
  },
);

/** The panel's look, shared by the live dialog, the alert dialog and the static preview. (With the text set about twice
 *  as large it can be taller than a phone: then the whole panel scrolls, so its keys are never past its foot.) */
export const dialogPanelVariants = cva(
  'relative flex max-h-[min(calc(100dvh-2rem),42rem)] w-[calc(100%-2rem)] flex-col gap-4 rounded-3xl slab-border bg-card p-5 text-foreground outline-none sm:gap-5 sm:p-7 [@media(max-width:19rem),(max-height:19rem)]:overflow-y-auto',
  {
    variants: {
      size: { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-2xl' },
    },
    defaultVariants: { size: 'md' },
  },
);

/** Centred and springy: pops up from a little below, settles with a slight overshoot; leaves fast. */
export const dialogMotionClass =
  'fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-90 data-[state=open]:slide-in-from-bottom-6 data-[state=open]:duration-300 data-[state=open]:ease-out data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:duration-150 data-[state=closed]:ease-out';

export interface DialogContentProps extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>, VariantProps<typeof dialogPanelVariants> {
  /** Show the X in the corner (default true). */
  showClose?: boolean;
  /** The X's accessible name. */
  closeLabel?: string;
  /** On open, focus the panel rather than its first control (default true); false lets the first field take focus (a search box). */
  focusPanel?: boolean;
}

/** The dialog's panel, portalled over a backdrop. */
export const DialogContent = React.forwardRef<HTMLDivElement, DialogContentProps>(function DialogContent(
  { className, size, showClose = true, closeLabel = 'Închide', focusPanel = true, onOpenAutoFocus, onCloseAutoFocus, children, ...props },
  ref,
) {
  const local = React.useRef<HTMLDivElement>(null);
  const { opener, restore } = useOpener(onCloseAutoFocus);
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content ref={composeRefs(ref, local)} data-slot="dialog-content"
        onOpenAutoFocus={(e) => {
          onOpenAutoFocus?.(e);
          if (e.defaultPrevented || !focusPanel) return;
          // focus the panel, not its first button: nothing looks pre-selected for the child
          e.preventDefault();
          local.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={restore}
        className={cn(dialogPanelVariants({ size }), dialogMotionClass, 'focus-visible:outline-none', className)}
        {...props}>
        <OpenerMark openerRef={opener} />
        <BackCloses />
        {children}
        {showClose && (
          <DialogPrimitive.Close data-slot="dialog-close" aria-label={closeLabel} className={cn(closeKeyClass, 'absolute right-3 top-3')}>
            <X aria-hidden />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
});

/**
 * A dialog panel drawn in place, open and still (no portal, no backdrop, no focus trap): for docs, previews and
 * screenshots. Children are the same parts as a live dialog (header, title, body, footer).
 */
export function DialogStatic({ className, size, showClose = true, closeLabel = 'Închide', children, ...props }: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof dialogPanelVariants> & { showClose?: boolean; closeLabel?: string }) {
  return (
    <DialogPrimitive.Root open={false}>
      <div data-slot="dialog-content" data-static="" className={cn(dialogPanelVariants({ size }), 'animate-pop', className)} {...props}>
        {children}
        {showClose && (
          <DialogPrimitive.Close aria-label={closeLabel} className={cn(closeKeyClass, 'absolute right-3 top-3')}>
            <X aria-hidden />
          </DialogPrimitive.Close>
        )}
      </div>
    </DialogPrimitive.Root>
  );
}

const illustrationTone = {
  success: 'bg-success-soft text-success-text',
  info: 'bg-info-soft text-info-text',
  warning: 'bg-warning-soft text-warning-text',
  danger: 'bg-danger-soft text-danger-text',
  super: 'bg-super-soft text-super-text',
  neutral: 'bg-muted text-muted-foreground',
} as const;

/** The illustration slot on top of a dialog: a soft tinted disc that pops in, holding an icon or a drawing. */
export function DialogIllustration({ className, tone = 'info', ...props }: React.HTMLAttributes<HTMLDivElement> & { tone?: keyof typeof illustrationTone }) {
  return (
    <div data-slot="dialog-illustration" aria-hidden
      className={cn('mx-auto grid size-28 place-items-center rounded-full animate-pop [animation-delay:80ms] [&_svg]:size-14', illustrationTone[tone], className)}
      {...props} />
  );
}

/** Title and description, centred. */
export function DialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="dialog-header" className={cn('grid grid-cols-[minmax(0,1fr)] gap-1.5 px-6 text-center [overflow-wrap:anywhere] max-[19rem]:px-0 max-[19rem]:pt-6 sm:gap-2', className)} {...props} />;
}

/** The big friendly title. */
export const DialogTitle = React.forwardRef<HTMLHeadingElement, React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>>(
  function DialogTitle({ className, ...props }, ref) {
    return <DialogPrimitive.Title ref={ref} data-slot="dialog-title" className={cn('text-h2 font-black tracking-tight text-heading max-[19rem]:text-[length:min(var(--text-h2),11vw)] sm:text-h1', className)} {...props} />;
  },
);

/** One or two short sentences under the title. */
export const DialogDescription = React.forwardRef<HTMLParagraphElement, React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>>(
  function DialogDescription({ className, ...props }, ref) {
    return <DialogPrimitive.Description ref={ref} data-slot="dialog-description" className={cn('text-body text-muted-foreground', className)} {...props} />;
  },
);

/** The middle of the dialog; scrolls on its own when the content is long, keeping title and actions in view. Its scroll
 * bar stands out in the panel's own padding, clear of the content (as the sheet's body does). `last`: no keys stand
 * under it, so what scrolls runs down to the panel's edge. */
export function DialogBody({ className, last, ...props }: React.HTMLAttributes<HTMLDivElement> & { last?: boolean }) {
  return <div data-slot="dialog-body" className={cn('-ml-1 -mr-4 min-h-0 flex-1 overflow-y-auto pl-1 pr-4 text-body [scrollbar-width:thin] sm:-mr-5 sm:pr-5', last && '-mb-5 rounded-br-3xl pb-5 sm:-mb-7 sm:pb-7', className)} {...props} />;
}

/** The actions: stacked full-width keys (primary on top), or a row on wider screens with `layout="row"`. */
export function DialogFooter({ className, layout = 'stack', ...props }: React.HTMLAttributes<HTMLDivElement> & { layout?: 'stack' | 'row' }) {
  return (
    <div data-slot="dialog-footer"
      className={cn('grid grid-cols-1 gap-3 [&>*]:w-full', layout === 'row' && 'sm:flex sm:flex-row-reverse sm:[&>*]:w-auto sm:[&>*]:flex-1', className)}
      {...props} />
  );
}
