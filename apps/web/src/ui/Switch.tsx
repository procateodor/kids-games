import { useId } from 'react';
import clsx from 'clsx';
import { Icon, type IconName } from './icons/Icon';
import css from './Switch.module.css';

export interface SwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  helper?: string;
  disabled?: boolean;
  /** A decorative icon before the words (the board for „Mod clasă”). */
  icon?: IconName;
  /** `inline`: as wide as its words and track, the words beside the track (a toolbar); default: a full-width settings row. */
  inline?: boolean;
  /** Keeps only the icon and the track; the label stays the accessible name. */
  labelHidden?: boolean;
  className?: string;
}

/**
 * Boolean setting: one native `<button role="switch">`, the whole row is the hit area (doc 12 §A.6). The one switch of
 * the app: a settings row by default, `inline` in a toolbar.
 */
export function Switch({ checked, onChange, label, helper, disabled, icon, inline, labelHidden, className }: SwitchProps) {
  const helperId = useId();
  return (
    <button type="button" role="switch" aria-checked={checked} className={clsx(css.row, inline && css.inline, className)} disabled={disabled}
      aria-label={labelHidden ? label : undefined} aria-describedby={helper ? helperId : undefined} onClick={() => onChange(!checked)}>
      {icon && <Icon name={icon} size={22} className={css.icon} />}
      {(!labelHidden || helper) && (
        <span className={css.text}>
          {!labelHidden && <span className={css.label}>{label}</span>}
          {helper && <span id={helperId} className={labelHidden ? 'visually-hidden' : css.helper}>{helper}</span>}
        </span>
      )}
      <span className={css.track} aria-hidden="true">
        <span className={css.thumb}><Icon name="check" size={16} /></span>
      </span>
    </button>
  );
}
