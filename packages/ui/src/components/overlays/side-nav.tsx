import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../../lib/cn';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip';

/**
 * SideNav (D-125): the app's navigation on tablets and laptops: a column of big icon rows with uppercase labels. The
 * active row sits in a coloured outline box that glides between rows. `collapsed` shrinks it to an icon rail; each
 * icon then shows its label in a tooltip (and keeps it as its accessible name). Dots and counts mark something new.
 */
const SideNavContext = React.createContext<{ id: string; collapsed: boolean }>({ id: 'side-nav', collapsed: false });

export interface SideNavProps extends React.HTMLAttributes<HTMLElement> {
  label?: string;
  /** Icon-only rail. */
  collapsed?: boolean;
  /** Something above the rows (a logo). */
  header?: React.ReactNode;
  /** Something pinned under the rows (a profile, settings). */
  footer?: React.ReactNode;
}

export function SideNav({ label = 'Navigare principală', collapsed = false, header, footer, className, children, ...props }: SideNavProps) {
  const id = React.useId();
  const ctx = React.useMemo(() => ({ id, collapsed }), [id, collapsed]);
  return (
    <SideNavContext.Provider value={ctx}>
      <nav aria-label={label} data-slot="side-nav" data-collapsed={collapsed || undefined}
        className={cn('flex h-full flex-col gap-4 border-r-2 border-border bg-background py-4 transition-[width] duration-300 ease-out', collapsed ? 'w-[5.25rem] items-center px-3' : 'w-64 px-4', className)} {...props}>
        {header}
        <ul className="grid w-full gap-1.5">{children}</ul>
        {footer && <div className="mt-auto w-full">{footer}</div>}
      </nav>
    </SideNavContext.Provider>
  );
}

/** A small uppercase heading over a group of rows (hidden in the rail). */
export function SideNavHeading({ className, ...props }: React.HTMLAttributes<HTMLLIElement>) {
  const { collapsed } = React.useContext(SideNavContext);
  if (collapsed) return <li aria-hidden className="mx-auto my-1 h-0.5 w-8 rounded-full bg-border" />;
  return <li data-slot="side-nav-heading" className={cn('px-3 pb-1 pt-3 text-caption font-extrabold uppercase tracking-[0.1em] text-subtle', className)} {...props} />;
}

export interface SideNavItemProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  dot?: boolean;
  count?: number;
  newLabel?: string;
  href?: string;
}

export function SideNavItem({ icon, label, active = false, dot = false, count, newLabel = 'noutăți', href, className, ...props }: SideNavItemProps) {
  const { id, collapsed } = React.useContext(SideNavContext);
  const reduce = useReducedMotion();
  const marker = count !== undefined || dot;
  const cls = cn(
    'relative flex min-h-12 w-full items-center gap-4 rounded-xl text-button font-extrabold uppercase tracking-[0.06em] outline-none transition-colors duration-150',
    collapsed ? 'size-14 justify-center' : 'px-3',
    active ? 'text-heading [&_[data-slot=nav-icon]]:text-link' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
    'disabled:pointer-events-none disabled:text-disabled-foreground',
    className,
  );
  const body = (
    <>
      {active && (
        <motion.span layoutId={`${id}-active`} aria-hidden
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 38 }}
          className="absolute inset-0 rounded-xl border-2 border-blue-300 bg-info-soft dark:border-blue-600" />
      )}
      <span data-slot="nav-icon" className="relative grid size-8 shrink-0 place-items-center [&_svg]:size-7">
        {icon}
        {marker && collapsed && (
          <span aria-hidden className={cn('absolute -right-1.5 -top-1 grid place-items-center rounded-full bg-red-700 font-black text-white ring-2 ring-background',
            count !== undefined ? 'h-[1.125rem] min-w-[1.125rem] px-1 text-[0.625rem] tracking-normal' : 'size-3')}>
            {count !== undefined ? (count > 99 ? '99+' : count) : null}
          </span>
        )}
      </span>
      <span className={cn('relative flex-1 truncate py-0.5 text-left leading-[1.3]', collapsed && 'sr-only')}>{label}</span>
      {marker && !collapsed && (
        <span aria-hidden className={cn('relative grid place-items-center rounded-full bg-red-700 font-black text-white',
          count !== undefined ? 'h-6 min-w-6 px-1.5 text-caption tracking-normal' : 'size-3')}>
          {count !== undefined ? (count > 99 ? '99+' : count) : null}
        </span>
      )}
      {marker && <span className="sr-only">{count !== undefined ? `, ${count} ${newLabel}` : `, ${newLabel}`}</span>}
    </>
  );
  const control = href
    ? <a href={href} aria-current={active ? 'page' : undefined} data-slot="side-nav-item" data-active={active || undefined} className={cls}>{body}</a>
    : <button type="button" aria-current={active ? 'page' : undefined} data-slot="side-nav-item" data-active={active || undefined} className={cls} {...props}>{body}</button>;
  return (
    <li className="flex justify-center">
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>{control}</TooltipTrigger>
          <TooltipContent side="right">{label}</TooltipContent>
        </Tooltip>
      ) : control}
    </li>
  );
}
