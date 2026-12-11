import type { ReactNode } from 'react';
import { Icon } from './icons/Icon';
import css from './Banner.module.css';

export function Banner({ tone = 'info', children }: { tone?: 'info' | 'warning'; children: ReactNode }) {
  return (
    <div role="note" className={css.banner} data-tone={tone}>
      <Icon name={tone === 'info' ? 'info' : 'warning'} size={24} />
      <span>{children}</span>
    </div>
  );
}
