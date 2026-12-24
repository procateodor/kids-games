import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { AnimatePresence, motion, useReducedMotionConfig } from 'motion/react';
import { Lightbulb, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { closeKeyClass } from './internal';
import { toneIcon, type FeedbackTone } from './status';

/**
 * Alert / Callout (D-125): a tinted panel in the flow of the page: info, success, warning, danger, or a neutral `tip`.
 * Its icon sits at the top of the first line (it stays on top when the text wraps); a bold title, a line of text, an
 * optional action, and an X when `onDismiss` is given (it folds away). Tone is shown by icon and colour together.
 */
export const alertVariants = cva('relative flex items-start gap-3 rounded-2xl border-2 p-4 text-foreground', {
  variants: {
    tone: {
      info: 'border-blue-100 bg-info-soft dark:border-blue-700/50 [&_[data-slot=alert-icon]]:text-info-text',
      success: 'border-green-100 bg-success-soft dark:border-green-700/60 [&_[data-slot=alert-icon]]:text-success-text',
      warning: 'border-gold-200/70 bg-warning-soft dark:border-gold-700/60 [&_[data-slot=alert-icon]]:text-warning-text',
      danger: 'border-red-200 bg-danger-soft dark:border-red-700/60 [&_[data-slot=alert-icon]]:text-danger-text',
      tip: 'border-border bg-muted [&_[data-slot=alert-icon]]:text-gold-600 dark:[&_[data-slot=alert-icon]]:text-gold-500',
    },
  },
  defaultVariants: { tone: 'info' },
});

type AlertTone = NonNullable<VariantProps<typeof alertVariants>['tone']>;

export interface AlertProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'>, VariantProps<typeof alertVariants> {
  title?: React.ReactNode;
  /** Replace the tone's icon, or `false` for none. */
  icon?: React.ReactNode | false;
  /** A key or link under the text. */
  action?: React.ReactNode;
  /** Draw an X; called after the panel has folded away. */
  onDismiss?: () => void;
  dismissLabel?: string;
}

export function Alert({ tone = 'info', title, icon, action, onDismiss, dismissLabel = 'Închide', className, children, role, ...props }: AlertProps) {
  const [open, setOpen] = React.useState(true);
  const reduce = useReducedMotionConfig();
  const t: AlertTone = tone ?? 'info';
  const Icon = t === 'tip' ? Lightbulb : toneIcon[t as FeedbackTone];
  return (
    <AnimatePresence initial={false} onExitComplete={onDismiss}>
      {open && (
        <motion.div key="alert" exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0, scale: 0.96, marginTop: 0, marginBottom: 0 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }} style={{ overflow: 'hidden' }}>
          <div data-slot="alert" data-tone={t} role={role ?? (t === 'danger' ? 'alert' : undefined)}
            className={cn(alertVariants({ tone: t }), className)} {...props}>
            {icon !== false && (
              <span data-slot="alert-icon" aria-hidden className="flex h-6 shrink-0 items-center [&_svg]:size-6 [&_svg]:stroke-[2.5]">
                {icon ?? <Icon />}
              </span>
            )}
            <div className="grid min-w-0 flex-1 gap-1">
              {title && <p data-slot="alert-title" className="text-body font-extrabold leading-6 text-heading">{title}</p>}
              {children && <div data-slot="alert-description" className={cn('text-small', !title && 'pt-0.5')}>{children}</div>}
              {action && <div data-slot="alert-action" className="mt-2 flex flex-wrap gap-2">{action}</div>}
            </div>
            {onDismiss && (
              <button type="button" onClick={() => setOpen(false)} aria-label={dismissLabel} className={cn(closeKeyClass, '-my-2 -mr-2 size-10 [&_svg]:size-5')}>
                <X aria-hidden />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
