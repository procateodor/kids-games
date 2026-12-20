import * as React from 'react';
import { Toaster as Sonner, toast as sonnerToast, type ExternalToast, type ToasterProps } from 'sonner';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { closeKeyClass } from './internal';
import { toneDisc, toneIcon, type FeedbackTone } from './status';

/**
 * Toasts (D-125), on sonner: a short message that slides in at the top and leaves by itself (or by swipe or the X).
 * A slab card with a tone disc (success, info, warning, danger, each with its own icon), a bold title, an optional
 * line and one action key. Mount `<Toaster />` once near the root; call `toast.success('Salvat!')` from anywhere.
 */
export interface ToastCardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: FeedbackTone;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Replace the tone's icon. */
  icon?: React.ReactNode;
  action?: { label: string; onClick: () => void };
  onDismiss?: () => void;
  dismissLabel?: string;
}

/** The toast's card, also usable on its own (docs, previews). */
export function ToastCard({ tone = 'info', title, description, icon, action, onDismiss, dismissLabel = 'Închide', className, ...props }: ToastCardProps) {
  const Icon = toneIcon[tone];
  return (
    <div data-slot="toast" data-tone={tone}
      className={cn('pointer-events-auto flex w-full items-start gap-3 rounded-2xl slab-border bg-card p-3 pr-2 text-foreground', className)}
      {...props}>
      <span aria-hidden className={cn('grid size-10 shrink-0 place-items-center rounded-full [&_svg]:size-6 [&_svg]:stroke-[2.5]', toneDisc[tone])}>
        {icon ?? <Icon />}
      </span>
      <div className="grid min-w-0 flex-1 gap-0.5 self-center py-0.5">
        <p className="text-body font-extrabold leading-snug text-heading">{title}</p>
        {description && <p className="text-small text-muted-foreground">{description}</p>}
        {action && (
          <button type="button" onClick={action.onClick}
            className="pressable face-secondary mt-2 inline-flex h-11 w-fit items-center rounded-lg px-4 text-caption font-extrabold uppercase tracking-[0.06em] [--depth:3px]">
            {action.label}
          </button>
        )}
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} aria-label={dismissLabel} className={cn(closeKeyClass, '-my-0.5 -mr-1 [&_svg]:size-5')}>
          <X aria-hidden />
        </button>
      )}
    </div>
  );
}

export interface ToastOptions extends Pick<ExternalToast, 'id' | 'duration' | 'onDismiss' | 'onAutoClose' | 'position' | 'dismissible'> {
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: { label: string; onClick: () => void };
  /** Draw the X (default true). */
  closeButton?: boolean;
}

/** How long a toast with an action, or a danger toast, stays (others keep the Toaster's 4 s). */
const LONG_TOAST_MS = 9000;

function show(tone: FeedbackTone, title: React.ReactNode, { description, icon, action, closeButton = true, ...opts }: ToastOptions = {}) {
  return sonnerToast.custom(
    (id) => (
      <ToastCard tone={tone} title={title} description={description} icon={icon}
        action={action && { label: action.label, onClick: () => { action.onClick(); sonnerToast.dismiss(id); } }}
        onDismiss={closeButton ? () => sonnerToast.dismiss(id) : undefined} />
    ),
    // something to act on or a problem needs longer to read than a passing note
    { ...opts, duration: opts.duration ?? (action || tone === 'danger' ? LONG_TOAST_MS : undefined) },
  );
}

/** Show a toast: `toast('Hello')` is info; `toast.success`, `.info`, `.warning`, `.danger`; `toast.dismiss(id?)`. */
export const toast = Object.assign((title: React.ReactNode, opts?: ToastOptions) => show('info', title, opts), {
  info: (title: React.ReactNode, opts?: ToastOptions) => show('info', title, opts),
  success: (title: React.ReactNode, opts?: ToastOptions) => show('success', title, opts),
  warning: (title: React.ReactNode, opts?: ToastOptions) => show('warning', title, opts),
  danger: (title: React.ReactNode, opts?: ToastOptions) => show('danger', title, opts),
  dismiss: (id?: string | number) => sonnerToast.dismiss(id),
});

/** Where toasts appear: top centre, three at a time, 4 s each (9 s with an action or for a problem). Mount once. */
/** One width for every toast (sonner sizes only the toasts it styles itself; ours are custom). */
const TOAST_WIDTH = 'min(24rem, calc(100vw - 2rem))';

export function Toaster({ position = 'top-center', gap = 12, visibleToasts = 3, duration = 4000, offset = 16, style, toastOptions, ...props }: ToasterProps) {
  return (
    <Sonner
      position={position} gap={gap} visibleToasts={visibleToasts} duration={duration} offset={offset} containerAriaLabel="Notificări"
      // sonner centres its stack from --width; each toast then fills it, so they share one width and one centre line
      style={{ '--width': TOAST_WIDTH, ...style } as React.CSSProperties}
      toastOptions={{ ...toastOptions, className: cn('w-(--width)', toastOptions?.className) }}
      {...props}
    />
  );
}
