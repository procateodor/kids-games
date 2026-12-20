import * as React from 'react';
import { AlertDialog as AlertDialogPrimitive } from 'radix-ui';
import { type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';
import { buttonVariants } from '../button';
import { dialogMotionClass, dialogPanelVariants } from './dialog';
import { OpenerMark, useOpener } from './internal';

/**
 * AlertDialog (D-125): a confirm that must be answered (no outside click to dismiss), for leaving a lesson or deleting
 * something. The safe choice is the big primary key on top; the destructive one sits below, red and quieter. Cancel
 * takes focus on open (the safe default for a keyboard).
 */
export const AlertDialog = AlertDialogPrimitive.Root;
export const AlertDialogTrigger = AlertDialogPrimitive.Trigger;

const overlayClass =
  'fixed inset-0 z-50 bg-overlay data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:duration-150';

export type AlertDialogContentProps = React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Content> & VariantProps<typeof dialogPanelVariants>;

/** The confirm's panel, portalled over a backdrop. */
export const AlertDialogContent = React.forwardRef<HTMLDivElement, AlertDialogContentProps>(function AlertDialogContent(
  { className, size = 'sm', onCloseAutoFocus, children, ...props },
  ref,
) {
  const { opener, restore } = useOpener(onCloseAutoFocus);
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Overlay data-slot="alert-dialog-overlay" className={overlayClass} />
      <AlertDialogPrimitive.Content ref={ref} data-slot="alert-dialog-content"
        onCloseAutoFocus={restore}
        className={cn(dialogPanelVariants({ size }), dialogMotionClass, 'focus-visible:outline-none', className)} {...props}>
        <OpenerMark openerRef={opener} />
        {children}
      </AlertDialogPrimitive.Content>
    </AlertDialogPrimitive.Portal>
  );
});

/** True inside AlertDialogStatic: Action and Cancel draw plain buttons there (Radix's need the live content). */
const StaticContext = React.createContext(false);

/** The confirm drawn in place, open and still (no portal, no backdrop): for docs and previews. */
export function AlertDialogStatic({ className, size = 'sm', ...props }: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof dialogPanelVariants>) {
  return (
    <AlertDialogPrimitive.Root open={false}>
      <StaticContext.Provider value>
        <div data-slot="alert-dialog-content" data-static="" role="group" className={cn(dialogPanelVariants({ size }), 'animate-pop', className)} {...props} />
      </StaticContext.Provider>
    </AlertDialogPrimitive.Root>
  );
}

/** Title and description, centred. */
export function AlertDialogHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="alert-dialog-header" className={cn('grid gap-2 text-center', className)} {...props} />;
}

export const AlertDialogTitle = React.forwardRef<HTMLHeadingElement, React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Title>>(
  function AlertDialogTitle({ className, ...props }, ref) {
    return <AlertDialogPrimitive.Title ref={ref} data-slot="alert-dialog-title" className={cn('text-h2 font-black tracking-tight text-heading', className)} {...props} />;
  },
);

export const AlertDialogDescription = React.forwardRef<HTMLParagraphElement, React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Description>>(
  function AlertDialogDescription({ className, ...props }, ref) {
    return <AlertDialogPrimitive.Description ref={ref} data-slot="alert-dialog-description" className={cn('text-body text-muted-foreground', className)} {...props} />;
  },
);

/** Stacked full-width keys. */
export function AlertDialogFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div data-slot="alert-dialog-footer" className={cn('grid gap-3 [&>*]:w-full', className)} {...props} />;
}

type KeyProps = { variant?: VariantProps<typeof buttonVariants>['variant']; size?: VariantProps<typeof buttonVariants>['size'] };

/** The confirming key (closes the dialog). `variant="danger"` for a destructive action. */
export const AlertDialogAction = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Action> & KeyProps>(
  function AlertDialogAction({ className, variant = 'primary', size = 'lg', ...props }, ref) {
    const isStatic = React.useContext(StaticContext);
    if (isStatic) {
      const { asChild: _asChild, ...rest } = props;
      return <button ref={ref} type="button" data-slot="alert-dialog-action" className={cn(buttonVariants({ variant, size, block: true }), className)} {...rest} />;
    }
    return <AlertDialogPrimitive.Action ref={ref} data-slot="alert-dialog-action" className={cn(buttonVariants({ variant, size, block: true }), className)} {...props} />;
  },
);

/** The safe way out (closes the dialog); takes focus on open. */
export const AlertDialogCancel = React.forwardRef<HTMLButtonElement, React.ComponentPropsWithoutRef<typeof AlertDialogPrimitive.Cancel> & KeyProps>(
  function AlertDialogCancel({ className, variant = 'ghost', size = 'lg', ...props }, ref) {
    const isStatic = React.useContext(StaticContext);
    if (isStatic) {
      const { asChild: _asChild, ...rest } = props;
      return <button ref={ref} type="button" data-slot="alert-dialog-cancel" className={cn(buttonVariants({ variant, size, block: true }), className)} {...rest} />;
    }
    return <AlertDialogPrimitive.Cancel ref={ref} data-slot="alert-dialog-cancel" className={cn(buttonVariants({ variant, size, block: true }), className)} {...props} />;
  },
);
