import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from './icons/Icon';
import css from './Banner.module.css';

export type BannerTone = 'info' | 'warning' | 'success' | 'error';
export type BannerRole = 'note' | 'status' | 'alert';

const ICON: Record<BannerTone, IconName> = { info: 'info', warning: 'warning', success: 'check', error: 'warning' };
/** The live region a tone gets unless told otherwise: a calm note is not announced, news is polite, a failure at once. */
const ROLE: Record<BannerTone, BannerRole> = { info: 'note', warning: 'note', success: 'status', error: 'alert' };

export interface BannerProps {
  tone?: BannerTone;
  children: ReactNode;
  /** Overrides the tone's live region (`note` for info and warning, `status` for success, `alert` for error). */
  role?: BannerRole;
  /** `span` when the banner sits inside a line of text (a paragraph, a heading); it looks the same. */
  as?: 'div' | 'span';
  className?: string;
  /** Test ids and state markers (`data-testid`, `data-failure`). */
  [data: `data-${string}`]: string | undefined;
}

/**
 * The one banner of the app (doc 12; D-102): paper with a tinted icon tile, the landing's benefit-card language.
 * `info` and `warning` are calm notes on a page (the child screens' storage notes); `success` and `error` are the
 * adult pages' news and failures (`ui/adult` StatusBanner and ErrorBanner are built on it).
 */
export function Banner({ tone = 'info', children, role, as = 'div', className, ...rest }: BannerProps) {
  const Tag = as;
  return (
    <Tag role={role ?? ROLE[tone]} className={clsx(css.banner, className)} data-tone={tone} {...rest}>
      <span className={css.tile} aria-hidden="true"><Icon name={ICON[tone]} size={22} /></span>
      <span className={css.text}>{children}</span>
    </Tag>
  );
}
