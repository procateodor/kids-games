import * as React from 'react';
import { cn } from '../../lib/cn';

/**
 * EmptyState (D-125): what a screen says when there is nothing yet (no games played, no results). A friendly drawing
 * or icon on a soft disc that floats gently, a short title, one line, and the one action that fills the space.
 */
const discTone = {
  info: 'bg-info-soft text-info-text',
  success: 'bg-success-soft text-success-text',
  warning: 'bg-warning-soft text-warning-text',
  super: 'bg-super-soft text-super-text',
  neutral: 'bg-muted text-subtle',
} as const;

export interface EmptyStateProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  /** An icon (drawn on a tinted disc) or a full illustration (`media="illustration"`). */
  icon?: React.ReactNode;
  /** Draw `icon` as-is, without the disc (a character, a scene). */
  bare?: boolean;
  tone?: keyof typeof discTone;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** One or two keys. */
  action?: React.ReactNode;
  size?: 'sm' | 'md';
  /** In a bordered dashed box (an empty list inside a page). */
  framed?: boolean;
}

export function EmptyState({ icon, bare = false, tone = 'info', title, description, action, size = 'md', framed = false, className, ...props }: EmptyStateProps) {
  return (
    <div data-slot="empty-state"
      className={cn('flex flex-col items-center text-center', size === 'md' ? 'gap-3 px-6 py-10' : 'gap-2 px-4 py-6', framed && 'rounded-3xl border-2 border-dashed border-border-strong', className)}
      {...props}>
      {icon && (bare
        ? <div aria-hidden className="mb-1 animate-float">{icon}</div>
        : (
          <div aria-hidden className={cn('mb-1 grid animate-float place-items-center rounded-full', size === 'md' ? 'size-24 [&_svg]:size-12' : 'size-16 [&_svg]:size-8', discTone[tone])}>
            {icon}
          </div>
        ))}
      <h3 className={cn('font-black tracking-tight text-heading', size === 'md' ? 'text-h2' : 'text-h3')}>{title}</h3>
      {description && <p className={cn('max-w-sm text-muted-foreground', size === 'md' ? 'text-body' : 'text-small')}>{description}</p>}
      {action && <div className="mt-3 flex w-full max-w-xs flex-col gap-3 [&>*]:w-full">{action}</div>}
    </div>
  );
}
