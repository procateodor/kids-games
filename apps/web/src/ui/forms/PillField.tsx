import { useId, type ReactElement, type ReactNode, type Ref } from 'react';
import { Icon, type IconName } from '../icons/Icon';
import css from './PillField.module.css';
import field from './TextField.module.css';

export interface PillFieldProps {
  value: string; onChange: (v: string) => void; label: string; helper?: string; error?: string; maxLength?: number;
  placeholder?: string; type?: 'text' | 'search' | 'email'; onBlur?: () => void; autoComplete?: string; name?: string;
  /** The field must be filled in (native `required`; the caller still says what is wrong through `error`). */
  isRequired?: boolean;
  /** The label is read by assistive tech but not shown: only where the field's purpose is plain from what stands
   * around it (a heading just above, an icon, a placeholder), as in the landing's sign-up pill. */
  labelHidden?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  /** An icon name, or a drawn glyph (a 20 px svg). Decorative. */
  startIcon?: IconName | ReactElement;
  /** Laid out inside the pill after the field: a submit button. */
  end?: ReactNode;
  /** The name of the clear (×) button, shown while the field has text; it empties the field and returns the focus to it. */
  clearLabel?: string;
}

/**
 * The landing's sign-up pill (D-098, D-113): the field and its `end` inside one rounded white field with a plain light
 * border, `startIcon` before the field, a clear (×) button while it has text (`clearLabel`); focus shows on the pill, never as a box around the bare input. Native elements,
 * not react-aria (TextField): the landing loads it up front, and the primitives library would add about 13 kB to the
 * first bundle. Same contract as TextField: a label (visible or not), helper and error linked as the description,
 * `aria-invalid` with an error.
 */
export function PillField({ value, onChange, label, helper, error, maxLength, placeholder, type = 'text', onBlur, autoComplete, name, isRequired, labelHidden, inputRef, startIcon, end, clearLabel }: PillFieldProps) {
  const id = useId();
  const described = [helper && `${id}-h`, error && `${id}-e`].filter(Boolean).join(' ') || undefined;
  return (
    <div className={css.pillField}>
      <label htmlFor={id} className={labelHidden ? 'visually-hidden' : field.label}>{label}</label>
      <div className={css.pill} data-invalid={!!error || undefined}>
        {startIcon && (
          <span className={css.startIcon} aria-hidden="true">{typeof startIcon === 'string' ? <Icon name={startIcon} size={20} /> : startIcon}</span>
        )}
        <input ref={inputRef} id={id} className={css.pillInput} value={value} onChange={(e) => onChange(e.target.value)} type={type}
          maxLength={maxLength} placeholder={placeholder} onBlur={onBlur} autoComplete={autoComplete} name={name} required={isRequired}
          aria-invalid={error ? true : undefined} aria-describedby={described} />
        {clearLabel && value && (
          <button type="button" className={field.clear} aria-label={clearLabel} title={clearLabel} onClick={(e) => { onChange(''); e.currentTarget.parentElement?.querySelector('input')?.focus(); }}>
            <Icon name="close" size={18} />
          </button>
        )}
        {end && <span className={css.end}>{end}</span>}
      </div>
      {helper && <span id={`${id}-h`} className={field.helper}>{helper}</span>}
      {error && <span id={`${id}-e`} className={css.pillError}>{error}</span>}
    </div>
  );
}
