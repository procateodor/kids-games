import * as React from 'react';
import { Slot } from 'radix-ui';
import { ChevronRight, MoreHorizontal } from 'lucide-react';
import { cn } from '../../lib/cn';

/**
 * Breadcrumb (D-125): where you are in a grown-up area (Parents › Ana › Reports). Bold rounded links, a chevron between,
 * the current page in heading colour with `aria-current`. `BreadcrumbEllipsis` stands in for folded middle steps.
 */
export function Breadcrumb({ label = 'Breadcrumb', ...props }: React.HTMLAttributes<HTMLElement> & { label?: string }) {
  return <nav aria-label={label} data-slot="breadcrumb" {...props} />;
}

export function BreadcrumbList({ className, ...props }: React.OlHTMLAttributes<HTMLOListElement>) {
  return <ol data-slot="breadcrumb-list" className={cn('flex flex-wrap items-center gap-1 text-small font-bold text-muted-foreground', className)} {...props} />;
}

export function BreadcrumbItem({ className, ...props }: React.LiHTMLAttributes<HTMLLIElement>) {
  return <li data-slot="breadcrumb-item" className={cn('inline-flex items-center gap-1.5', className)} {...props} />;
}

/** A step you can go back to. `asChild` for a router link. */
export function BreadcrumbLink({ className, asChild, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'a';
  return (
    <Comp data-slot="breadcrumb-link"
      className={cn('inline-flex min-h-8 items-center gap-1.5 rounded-lg px-1.5 transition-colors hover:bg-muted hover:text-link [&_svg]:size-4', className)}
      {...props} />
  );
}

/** Where you are now. */
export function BreadcrumbPage({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return <span data-slot="breadcrumb-page" aria-current="page" className={cn('inline-flex items-center gap-1.5 px-1.5 font-extrabold text-heading [&_svg]:size-4', className)} {...props} />;
}

export function BreadcrumbSeparator({ className, children, ...props }: React.LiHTMLAttributes<HTMLLIElement>) {
  return (
    <li data-slot="breadcrumb-separator" role="presentation" aria-hidden className={cn('text-subtle [&_svg]:size-4 [&_svg]:stroke-[3]', className)} {...props}>
      {children ?? <ChevronRight />}
    </li>
  );
}

export function BreadcrumbEllipsis({ className, label = 'Mai mulți pași', ...props }: React.HTMLAttributes<HTMLSpanElement> & { label?: string }) {
  return (
    <span data-slot="breadcrumb-ellipsis" className={cn('grid size-8 place-items-center', className)} {...props}>
      <MoreHorizontal className="size-4" aria-hidden />
      <span className="sr-only">{label}</span>
    </span>
  );
}
