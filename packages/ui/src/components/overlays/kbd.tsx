import * as React from 'react';
import { cn } from '../../lib/cn';

/** Kbd (D-125): a key cap for keyboard hints (⌘K, Esc, arrows), a tiny slab with a foot; `KbdGroup` joins a chord. */
export function Kbd({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd data-slot="kbd"
      className={cn('inline-flex h-6 min-w-6 select-none items-center justify-center rounded-md border-2 border-b-[3px] border-border-strong bg-card px-1.5 font-sans text-caption font-extrabold leading-none text-muted-foreground [&_svg]:size-3.5', className)}
      {...props} />
  );
}

export function KbdGroup({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return <kbd data-slot="kbd-group" className={cn('inline-flex items-center gap-1 font-sans', className)} {...props} />;
}
