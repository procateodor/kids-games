import { useId } from 'react';
import { Icon } from './icons/Icon';
import css from './Switch.module.css';

/** Boolean setting: one native `<button role="switch">`, the whole row is the hit area (doc 12 §A.6). */
export function Switch({ checked, onChange, label, helper, disabled }: {
  checked: boolean; onChange: (next: boolean) => void; label: string; helper?: string; disabled?: boolean;
}) {
  const helperId = useId();
  return (
    <button type="button" role="switch" aria-checked={checked} className={css.row} disabled={disabled}
      aria-describedby={helper ? helperId : undefined} onClick={() => onChange(!checked)}>
      <span className={css.text}>
        <span className={css.label}>{label}</span>
        {helper && <span id={helperId} className={css.helper}>{helper}</span>}
      </span>
      <span className={css.track} aria-hidden="true">
        <span className={css.thumb}><Icon name="check" size={16} /></span>
      </span>
    </button>
  );
}
