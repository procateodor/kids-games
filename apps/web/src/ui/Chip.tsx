import type { ButtonHTMLAttributes, ReactNode } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from './icons/Icon';
import css from './Chip.module.css';

/**
 * A chip's colour. The status tones (`success`, `retry`, `warning`, `info`) and `neutral` are tinted labels; `brand` is
 * the pale violet label (a subject). `selected` is a chosen filter shown outside its picker: the solid violet chip
 * (`--pill-selected-*`, the chosen option everywhere), as tall as a FilterChip, always with `onRemove`. `glass` is a
 * label on painted scenery (a count on the album's band): the frosted glass, no edge.
 */
export type ChipTone = 'neutral' | 'brand' | 'selected' | 'glass' | 'success' | 'retry' | 'warning' | 'info';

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
