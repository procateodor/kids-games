import type { ButtonHTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from './icons/Icon';
import css from './FilterChip.module.css';

/** A choice in a filter group: a paper chip at `--tap-min` that turns into the solid violet chip when chosen. */
export function FilterChip({ selected, onToggle, children }: { selected: boolean; onToggle: (next: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" className={css.filter} aria-pressed={selected} onClick={() => onToggle(!selected)}>
      <span className={css.check} aria-hidden="true"><Icon name="check" size={16} /></span>
      <span>{children}</span>
    </button>
  );
}

export interface ChipButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon?: IconName;
  children: ReactNode;
}

/**
 * A small action that sits among chips (D-105, paper): „Mai multe filtre”, „Șterge filtrele”, „Alege competența”. The
 * FilterChip's paper look, flat with a hairline and no edge, at `--tap-min` (72 px in classroom mode); never selected.
 */
export function ChipButton({ icon, children, className, type = 'button', ...rest }: ChipButtonProps) {
  return (
    <button type={type} className={clsx(css.filter, css.action, className)} {...rest}>
      {icon && <Icon name={icon} size={20} />}
      <span>{children}</span>
    </button>
  );
}
