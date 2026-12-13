import { useId } from 'react';
import { Icon } from '../icons/Icon';
import css from './Select.module.css';

export interface SelectOption<T extends string> { value: T; label: string; lang?: string }

/**
 * A dropdown (D-109): a native `<select>` (the phone's own picker, keyboard and screen readers for free), drawn as our
 * field: 56 px, white with the grey line and the white buttons' bottom edge, its chevron in a round slot at the end
 * (the button geometry: a 40 px slot, 8 px from the edge). For a choice of more than four options or of options the
 * child never makes (an adult's class list); four or fewer read better as a ChoiceGrid or a SegmentedControl.
 */
export function Select<T extends string>({ label, value, options, onChange, helper, labelHidden, disabled }: {
  label: string; value: T; options: SelectOption<T>[]; onChange: (v: T) => void; helper?: string; labelHidden?: boolean; disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className={css.field}>
      <label htmlFor={id} className={labelHidden ? 'visually-hidden' : css.label}>{label}</label>
      <span className={css.control}>
        <select id={id} className={css.select} value={value} disabled={disabled} aria-describedby={helper ? `${id}-h` : undefined}
          onChange={(e) => onChange(e.target.value as T)}>
          {options.map((o) => <option key={o.value} value={o.value} lang={o.lang}>{o.label}</option>)}
        </select>
        <span className={css.chevron} aria-hidden="true"><Icon name="chevron-down" size={20} /></span>
      </span>
      {helper && <span id={`${id}-h`} className={css.helper}>{helper}</span>}
    </div>
  );
}
