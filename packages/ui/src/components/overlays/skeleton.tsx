import * as React from 'react';
import { cn } from '../../lib/cn';

/**
 * Skeleton (D-125): grey placeholders in the shape of what is loading, with a soft shine sweeping across (still under
 * reduced motion). Pieces are hidden from screen readers; wrap a loading region in `aria-busy` with a spoken label.
 * `SkeletonText`, `SkeletonAvatar` and `SkeletonCard` are ready-made shapes.
 */
export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  shape?: 'line' | 'circle' | 'block';
}

export function Skeleton({ shape = 'block', className, ...props }: SkeletonProps) {
  return (
    <div data-slot="skeleton" aria-hidden
      className={cn(
        'relative overflow-hidden bg-track',
        'before:absolute before:inset-y-0 before:left-0 before:w-full before:animate-shine before:bg-linear-to-r before:from-transparent before:via-white/50 before:to-transparent dark:before:via-white/8',
        shape === 'line' && 'h-4 rounded-full',
        shape === 'circle' && 'aspect-square rounded-full',
        shape === 'block' && 'rounded-2xl',
        className,
      )}
      {...props} />
  );
}

/** A paragraph of lines; the last one is shorter. */
export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div data-slot="skeleton-text" aria-hidden className={cn('grid gap-2.5', className)}>
      {Array.from({ length: lines }, (_, i) => <Skeleton key={i} shape="line" className={i === lines - 1 && lines > 1 ? 'w-3/5' : 'w-full'} />)}
    </div>
  );
}

export function SkeletonAvatar({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return <Skeleton shape="circle" className={cn(size === 'sm' ? 'size-8' : size === 'md' ? 'size-12' : 'size-16', className)} />;
}

/** A game or lesson card loading: picture, title, two lines and a key. */
export function SkeletonCard({ className, label = 'Se încarcă' }: { className?: string; label?: string }) {
  return (
    <div data-slot="skeleton-card" role="status" aria-busy aria-label={label} className={cn('grid gap-4 rounded-2xl slab-border bg-card p-4', className)}>
      <Skeleton className="aspect-video w-full" />
      <div className="flex items-center gap-3">
        <SkeletonAvatar size="sm" />
        <Skeleton shape="line" className="h-5 w-2/3" />
      </div>
      <SkeletonText lines={2} />
      <Skeleton className="h-12 w-full rounded-lg" />
    </div>
  );
}
