import type { MouseEvent, ReactNode } from 'react';
import clsx from 'clsx';
import css from './SkipLink.module.css';

export interface SkipLinkProps {
  /** The id of the element to land on (the page's headline or main content). */
  target: string;
  children: ReactNode;
  className?: string;
}

/**
 * The first stop for the keyboard (WCAG 2.4.1): hidden until focused, then a pill at the top left of the nearest
 * positioned ancestor. It moves focus to `target` without touching the address (the router owns it); the target takes
 * focus from script only (tabindex -1), so it is not added to the tab order.
 */
export function SkipLink({ target, children, className }: SkipLinkProps) {
  const skip = (e: MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById(target);
    if (!el) return;
    e.preventDefault();
    if (!el.hasAttribute('tabindex')) el.tabIndex = -1;
    el.focus();
  };
  return <a className={clsx(css.skip, className)} href={`#${target}`} onClick={skip}>{children}</a>;
}
