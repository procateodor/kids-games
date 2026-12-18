import * as React from 'react';
import { Avatar as AvatarPrimitive } from 'radix-ui';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/cn';

/**
 * Avatar (D-125): a child's or a grown-up's picture in a circle; while it loads or if it fails, their initials on a
 * colour picked from the name (the same name always gets the same colour). Sizes xs–xl, an optional coloured ring
 * (the active profile, a reward), and a status dot with a spoken label. `AvatarGroup` overlaps a few and counts the rest.
 */
export const avatarVariants = cva('relative inline-flex shrink-0 select-none', {
  variants: {
    size: { xs: 'size-6 text-[0.625rem]', sm: 'size-8 text-caption', md: 'size-11 text-small', lg: 'size-14 text-body', xl: 'size-20 text-h2' },
    ring: {
      none: '',
      primary: 'rounded-full ring-[3px] ring-brand-500 ring-offset-2 ring-offset-background',
      secondary: 'rounded-full ring-[3px] ring-blue-500 ring-offset-2 ring-offset-background',
      gold: 'rounded-full ring-[3px] ring-gold-500 ring-offset-2 ring-offset-background',
      super: 'rounded-full ring-[3px] ring-purple-500 ring-offset-2 ring-offset-background',
      streak: 'rounded-full ring-[3px] ring-orange-500 ring-offset-2 ring-offset-background',
    },
  },
  defaultVariants: { size: 'md', ring: 'none' },
});

/** Initials backgrounds: dark enough for white bold initials. */
const FALLBACK_COLOURS = ['bg-green-800', 'bg-blue-800', 'bg-purple-700', 'bg-gold-700', 'bg-red-700', 'bg-night-600'] as const;

/** "Ana Maria Pop" → "AP"; "ana" → "A". */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toLocaleUpperCase('ro');
}

function colourOf(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return FALLBACK_COLOURS[h % FALLBACK_COLOURS.length] ?? 'bg-night-600';
}

const statusPaint = {
  online: 'bg-green-500',
  away: 'bg-gold-500',
  offline: 'bg-grey-400',
} as const;
const statusSize = { xs: 'size-2', sm: 'size-2.5', md: 'size-3', lg: 'size-3.5', xl: 'size-5' } as const;

export interface AvatarProps extends Omit<React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>, 'children'>, VariantProps<typeof avatarVariants> {
  /** Whose avatar: used for alt text, initials and the fallback colour. */
  name: string;
  src?: string;
  /** Override the initials (an emoji-free short text, or an icon). */
  fallback?: React.ReactNode;
  status?: keyof typeof statusPaint;
  /** Spoken status, e.g. "joacă acum". */
  statusLabel?: string;
}

export const Avatar = React.forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { name, src, fallback, size = 'md', ring, status, statusLabel, className, ...props },
  ref,
) {
  return (
    <span data-slot="avatar" className={cn(avatarVariants({ size, ring }), className)}>
      <AvatarPrimitive.Root ref={ref} className="relative flex size-full overflow-hidden rounded-full" {...props}>
        {src && <AvatarPrimitive.Image src={src} alt={name} className="size-full object-cover" />}
        <AvatarPrimitive.Fallback delayMs={src ? 300 : 0}
          className={cn('flex size-full items-center justify-center rounded-full font-black text-white [&_svg]:size-1/2', colourOf(name))}>
          {fallback ?? <><span aria-hidden>{initialsOf(name)}</span><span className="sr-only">{name}</span></>}
        </AvatarPrimitive.Fallback>
      </AvatarPrimitive.Root>
      {status && (
        <span data-slot="avatar-status" className={cn('absolute bottom-0 right-0 rounded-full ring-2 ring-background', statusPaint[status], statusSize[size ?? 'md'])}>
          <span className="sr-only">{statusLabel ?? status}</span>
        </span>
      )}
    </span>
  );
});

export interface AvatarGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Show at most this many; the rest become "+N". */
  max?: number;
  size?: VariantProps<typeof avatarVariants>['size'];
  /** Spoken for the "+N" chip, e.g. (n) => `încă ${n}`. */
  moreLabel?: (n: number) => string;
}

export function AvatarGroup({ max = 4, size = 'md', moreLabel = (n) => `încă ${n}`, className, children, ...props }: AvatarGroupProps) {
  const all = React.Children.toArray(children);
  const shown = all.slice(0, max);
  const rest = all.length - shown.length;
  return (
    <div data-slot="avatar-group" role="group" className={cn('flex items-center', size === 'xs' || size === 'sm' ? '-space-x-1.5' : '-space-x-2', className)} {...props}>
      {shown.map((child, i) => (
        <span key={i} className="relative inline-flex rounded-full ring-[3px] ring-background">{child}</span>
      ))}
      {rest > 0 && (
        <span className={cn(avatarVariants({ size }), 'relative items-center justify-center rounded-full bg-muted font-black text-muted-foreground ring-[3px] ring-background')}>
          <span aria-hidden>+{rest}</span>
          <span className="sr-only">{moreLabel(rest)}</span>
        </span>
      )}
    </div>
  );
}
