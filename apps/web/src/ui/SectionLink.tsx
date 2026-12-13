import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import type { IconName } from './icons/Icon';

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
export function SectionLink({ to, className, children, onClick }: { to: string; className?: string; children: ReactNode; onClick?(): void }) {
  const { pathname } = useLocation();
  return <Link to={to} className={className} onClick={onClick} aria-current={isSectionActive(pathname, to) ? 'page' : undefined}>{children}</Link>;
}
