import * as React from 'react';
import { Separator as SeparatorPrimitive } from 'radix-ui';
import { cn } from '../../lib/cn';

/**
 * Separator (D-125): a 2 px rounded line between groups, horizontal or vertical; decorative by default. With `label`
 * it becomes a divider with a word in the middle ("sau").
 */
export interface SeparatorProps extends React.ComponentPropsWithoutRef<typeof SeparatorPrimitive.Root> {
  label?: React.ReactNode;
}

export const Separator = React.forwardRef<HTMLDivElement, SeparatorProps>(function Separator(
  { className, orientation = 'horizontal', decorative = true, label, ...props },
  ref,
) {
  const line = (extra?: string) => (
    <SeparatorPrimitive.Root ref={label ? undefined : ref} data-slot="separator" orientation={orientation} decorative={decorative}
      className={cn('shrink-0 rounded-full bg-border', orientation === 'horizontal' ? 'h-0.5 w-full' : 'w-0.5 self-stretch', extra, !label && className)} {...props} />
  );
  if (!label || orientation === 'vertical') return line();
  return (
    <div ref={ref} data-slot="separator-labelled" className={cn('flex items-center gap-4', className)}>
      {line('flex-1')}
      <span className="text-caption font-extrabold uppercase tracking-[0.1em] text-subtle">{label}</span>
      {line('flex-1')}
    </div>
  );
});
