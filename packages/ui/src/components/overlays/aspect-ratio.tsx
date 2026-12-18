import * as React from 'react';
import { AspectRatio as AspectRatioPrimitive } from 'radix-ui';
import { cn } from '../../lib/cn';

/** AspectRatio (D-125): keeps a picture, video or game stage at a fixed ratio (16/9, 4/3, 1) at any width, clipped round. */
export const AspectRatio = React.forwardRef<HTMLDivElement, React.ComponentPropsWithoutRef<typeof AspectRatioPrimitive.Root>>(function AspectRatio(
  { className, ...props },
  ref,
) {
  return <AspectRatioPrimitive.Root ref={ref} data-slot="aspect-ratio" className={cn('overflow-hidden rounded-2xl', className)} {...props} />;
});
