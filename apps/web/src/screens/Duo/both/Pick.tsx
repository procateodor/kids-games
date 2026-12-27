import type { ComponentProps } from 'react';
import { cn } from '@poiana/ui';

/** A way of sitting, or the switch of the other's play: a picture and its name, lit when it is on. */
export function Pick({ on, name, role, children, className, ...props }: ComponentProps<'button'> & { on: boolean; name: string }) {
  return (
    <button type="button" role={role} aria-checked={on} {...props}
      className={cn('chosen-key flex min-h-[52px] min-w-0 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-b-4 px-2 py-1 text-small leading-tight font-extrabold text-heading transition-[background-color,border-color,translate] duration-150 ease-out active:translate-y-0.5',
        on ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/20' : 'border-border-strong bg-card hover:bg-muted', className)}>
      <span aria-hidden className={cn('shrink-0 [&_svg]:w-auto', !on && 'opacity-60 grayscale')}>{children}</span>
      <span className="min-w-0">{name}</span>
    </button>
  );
}
