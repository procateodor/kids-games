import { FieldError, Input, Label, Text, TextField as AriaTextField } from 'react-aria-components';
import css from './TextField.module.css';

/** Visible label; helper and error linked as description; no placeholder-only fields (doc 20 §4.4). */
export function TextField({ value, onChange, label, helper, error, maxLength, placeholder, type = 'text', onBlur, autoComplete, name }: {
  value: string; onChange: (v: string) => void; label: string; helper?: string; error?: string; maxLength?: number;
  placeholder?: string; type?: 'text' | 'search' | 'email' | 'password'; onBlur?: () => void; autoComplete?: string; name?: string;
}) {
  return (
    <AriaTextField value={value} onChange={onChange} maxLength={maxLength} isInvalid={!!error} type={type} onBlur={onBlur}
      autoComplete={autoComplete} name={name} className={css.field}>
      <Label className={css.label}>{label}</Label>
      <Input className={css.input} placeholder={placeholder} />
      {helper && <Text slot="description" className={css.helper}>{helper}</Text>}
      <FieldError className={css.error}>{error}</FieldError>
    </AriaTextField>
  );
}
