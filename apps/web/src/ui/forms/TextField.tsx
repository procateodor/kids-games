import type { Ref } from 'react';
import { Button as AriaButton, FieldError, Input, Label, Text, TextField as AriaTextField } from 'react-aria-components';
import { Icon } from '../icons/Icon';
import css from './TextField.module.css';

export interface TextFieldProps {
  value: string; onChange: (v: string) => void; label: string; helper?: string; error?: string; maxLength?: number;
  placeholder?: string; type?: 'text' | 'search' | 'email' | 'password'; onBlur?: () => void; autoComplete?: string; name?: string;
  /** The field must be filled in (native `required`; the caller still says what is wrong through `error`). */
  isRequired?: boolean;
  /** The label is read by assistive tech but not shown, only where the field's purpose is plain from what stands around it. */
  labelHidden?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  /** The name of the clear (×) button, shown while the field has text (D-113). */
  clearLabel?: string;
}

/**
 * The adults' boxed field: visible label; helper and error linked as description; no placeholder-only fields (doc 20
 * §4.4). The landing's sign-up pill is PillField (native elements, so the landing's first bundle stays light).
 */
export function TextField({ value, onChange, label, helper, error, maxLength, placeholder, type = 'text', onBlur, autoComplete, name, isRequired, labelHidden, inputRef, clearLabel }: TextFieldProps) {
  return (
    <AriaTextField value={value} onChange={onChange} maxLength={maxLength} isInvalid={!!error} type={type} onBlur={onBlur}
      autoComplete={autoComplete} name={name} isRequired={isRequired} className={css.field}>
      <Label className={labelHidden ? 'visually-hidden' : css.label}>{label}</Label>
      <span className={css.control}>
        <Input ref={inputRef} className={clearLabel ? `${css.input} ${css.withClear}` : css.input} placeholder={placeholder} />
        {clearLabel && value && (
          <AriaButton className={css.clear} aria-label={clearLabel} onPress={() => onChange('')}><Icon name="close" size={18} /></AriaButton>
        )}
      </span>
      {helper && <Text slot="description" className={css.helper}>{helper}</Text>}
      <FieldError className={css.error}>{error}</FieldError>
    </AriaTextField>
  );
}
