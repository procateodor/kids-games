import type { ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from './icons/Icon';
import css from './Chip.module.css';

export type ChipTone = 'neutral' | 'brand' | 'success' | 'retry' | 'warning' | 'info';

export function Chip({ tone = 'neutral', icon, onRemove, removeLabel, children, className }: {
  tone?: ChipTone; icon?: IconName; onRemove?: () => void; removeLabel?: string; children: ReactNode; className?: string;
}) {
  return (
    <span className={clsx(css.chip, className)} data-tone={tone} data-removable={onRemove ? '' : undefined}>
      {icon && <Icon name={icon} size={16} />}
      <span>{children}</span>
      {onRemove && (
        <button type="button" className={css.remove} onClick={onRemove} aria-label={removeLabel}>
          <Icon name="close" size={18} />
        </button>
      )}
    </span>
  );
}

export function FilterChip({ selected, onToggle, children }: { selected: boolean; onToggle: (next: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" className={css.filter} aria-pressed={selected} onClick={() => onToggle(!selected)}>
      <span className={css.check} aria-hidden="true"><Icon name="check" size={16} /></span>
      <span>{children}</span>
    </button>
  );
}
