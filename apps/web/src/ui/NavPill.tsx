import clsx from 'clsx';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { Icon, type IconName } from './icons/Icon';
import glass from './scenery/glass.module.css';
import css from './NavPill.module.css';

export interface NavItem { to: string; label: string; icon: IconName }

/**
 * Whether a section link (`/jocuri/`, written with its trailing slash so GitHub Pages serves it without a redirect)
 * is the current page: the section itself, with or without the slash, or any page under it (`/jocuri/<id>/`).
 * React Router's `NavLink` would not mark `/jocuri/` current at `/jocuri`.
 */
export function isSectionActive(pathname: string, to: string): boolean {
  const base = to.endsWith('/') ? to.slice(0, -1) : to;
  return pathname === base || pathname.startsWith(`${base}/`);
}

/** A section link that is `aria-current="page"` on its section, slash or not (see `isSectionActive`). */
export function SectionLink({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  const { pathname } = useLocation();
  return <Link to={to} className={className} aria-current={isSectionActive(pathname, to) ? 'page' : undefined}>{children}</Link>;
}

/**
 * The main navigation as one frosted pill (D-102; the landing hero's tabs, D-098): 56 px tabs (72 in classroom mode),
 * the current page a solid violet chip (`aria-current`). Below 1024 px the tabs show their words only.
 */
export function NavPill({ items, label, className }: { items: NavItem[]; label: string; className?: string }) {
  return (
    <nav aria-label={label} className={clsx(glass.glass, css.pill, className)}>
      {items.map((n) => (
        <SectionLink key={n.to} to={n.to} className={css.tab}>
          <Icon name={n.icon} size={20} className={css.icon} />
          <span>{n.label}</span>
        </SectionLink>
      ))}
    </nav>
  );
}
