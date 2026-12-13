import type { ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';
import clsx from 'clsx';
import css from './TextLink.module.css';

/**
 * A link inside running text or a list of links: the link colour, underlined, a 48 px row (the adult pages' link).
 * `href` makes a plain anchor (a file, a mailto, another site); otherwise it is a router link to `to`.
 */
export function TextLink({ className, children, href, ...rest }: Omit<LinkProps, 'to' | 'className'> & { to?: LinkProps['to']; href?: string; className?: string; children: ReactNode }) {
  if (href) return <a href={href} className={clsx(css.link, className)} {...(rest as object)}>{children}</a>;
  return <Link to={rest.to ?? '/'} className={clsx(css.link, className)} {...rest}>{children}</Link>;
}
