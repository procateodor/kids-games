import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { TextField } from '../forms/TextField';

/**
 * react-hook-form fields on the primitives (doc 20 §4.4): every field has a visible label, its helper and its error
 * tied to it. Schema messages are keys of `account:errors.*`, translated here.
 */
export function FormTextField<T extends FieldValues>({ control, name, label, helper, type = 'text', autoComplete, maxLength }: {
  control: Control<T>; name: FieldPath<T>; label: string; helper?: string; type?: 'text' | 'email' | 'password';
  autoComplete?: string; maxLength?: number;
}) {
  const { t } = useTranslation('account');
  return (
    <Controller control={control} name={name} render={({ field, fieldState }) => (
      <TextField name={field.name} value={(field.value as string | undefined) ?? ''} onChange={field.onChange} onBlur={field.onBlur}
        label={label} helper={helper} type={type} autoComplete={autoComplete} maxLength={maxLength}
        error={fieldState.error?.message ? t(fieldState.error.message as 'errors.unknown') : undefined} />
    )} />
  );
}
