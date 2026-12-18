import * as React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '../../lib/cn';

/**
 * BottomNav (D-125): the app's tab bar on phones: 4–5 big icon tabs with short labels. The active tab sits in a
 * coloured outline box (like a selected answer tile) that glides between tabs, and its icon pops. A red dot or a count
 * marks something new (with a spoken label, not only colour). Sits on the safe area at the bottom.
 */
const NavContext = React.createContext<{ id: string; labels: boolean }>({ id: 'bottom-nav', labels: true });

export interface BottomNavProps extends React.HTMLAttributes<HTMLElement> {
  /** The nav's accessible name. */
  label?: string;
  /** Show the text under each icon (default true); icon-only tabs still carry their label for screen readers. */
  showLabels?: boolean;
}

export function BottomNav({ label = 'Navigare principală', showLabels = true, className, children, ...props }: BottomNavProps) {
  const id = React.useId();
  const ctx = React.useMemo(() => ({ id, labels: showLabels }), [id, showLabels]);
  return (
    <NavContext.Provider value={ctx}>
      <nav aria-label={label} data-slot="bottom-nav"
        className={cn('border-t-2 border-border bg-background px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2', className)} {...props}>
        <ul className="mx-auto flex max-w-lg items-stretch justify-around gap-1">{children}</ul>
      </nav>
    </NavContext.Provider>
  );
}

export interface BottomNavItemProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  /** A small red dot on the icon: something new. */
  dot?: boolean;
  /** A count bubble on the icon (wins over `dot`). */
  count?: number;
  /** Spoken with the dot or count, e.g. "lucruri noi". */
  newLabel?: string;
  /** Render as a link instead of a button. */
  href?: string;
}

export function BottomNavItem({ icon, label, active = false, dot = false, count, newLabel = 'noutăți', href, className, ...props }: BottomNavItemProps) {
  const { id, labels } = React.useContext(NavContext);
  const reduce = useReducedMotion();
  const cls = cn(
    'relative flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[0.6875rem] font-extrabold uppercase tracking-[0.06em] outline-none transition-colors duration-150',
    active ? 'text-heading [&_[data-slot=nav-icon]]:text-link' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
    'disabled:pointer-events-none disabled:text-disabled-foreground',
    className,
  );
  const body = (
    <>
      {active && (
        <motion.span layoutId={`${id}-active`} aria-hidden data-slot="bottom-nav-active"
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 36 }}
          className="absolute inset-0 rounded-xl border-2 border-blue-300 bg-info-soft dark:border-blue-600" />
      )}
      <motion.span key={active ? 'on' : 'off'} initial={active && !reduce ? { scale: 0.7 } : false} animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 600, damping: 18 }}
        data-slot="nav-icon" className="relative grid size-8 place-items-center [&_svg]:size-7">
        {icon}
        {(count !== undefined || dot) && (
          <span aria-hidden data-slot="bottom-nav-badge"
            className={cn('absolute -right-1.5 -top-1 grid place-items-center rounded-full bg-red-700 font-black text-white ring-2 ring-background',
              count !== undefined ? 'h-[1.125rem] min-w-[1.125rem] px-1 text-[0.625rem] tracking-normal' : 'size-3')}>
            {count !== undefined ? (count > 99 ? '99+' : count) : null}
          </span>
        )}
      </motion.span>
      <span className={cn('relative', !labels && 'sr-only')}>{label}</span>
      {(count !== undefined || dot) && <span className="sr-only">{count !== undefined ? `, ${count} ${newLabel}` : `, ${newLabel}`}</span>}
    </>
  );
  return (
    <li className="flex flex-1">
      {href
        ? <a href={href} aria-current={active ? 'page' : undefined} data-slot="bottom-nav-item" data-active={active || undefined} className={cls}>{body}</a>
        : <button type="button" aria-current={active ? 'page' : undefined} data-slot="bottom-nav-item" data-active={active || undefined} className={cls} {...props}>{body}</button>}
    </li>
  );
}
