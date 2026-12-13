import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router';
import { useSettings } from '@/platform/settings/settingsStore';
import { AuthError, signUp, type AuthFailure } from '@/platform/session/authApi';
import { useSession } from '@/platform/session/sessionStore';
import { Button } from '@/ui/Button';
import { ConsentCheckbox } from '@/ui/adult/ConsentCheckbox';
import { ErrorBanner } from '@/ui/adult/ErrorBanner';
import { FormTextField } from '@/ui/adult/formBindings';
import { TextLink } from '@/ui/TextLink';
import { createForm } from './forms';
import css from './account.module.css';

/** Create an account (doc 22 §4): adults only; the documents are accepted explicitly, never pre-ticked. */
export function CreateAccount() {
  const { t } = useTranslation('account');
  const navigate = useNavigate();
  const locale = useSettings((s) => s.locale);
  const signedIn = useSession((s) => !!s.profile);
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const form = useForm({
    resolver: zodResolver(createForm),
    defaultValues: { name: '', email: '', password: '', terms: false as unknown as true, privacy: false as unknown as true },
  });
  if (signedIn) return <Navigate to="/cont" replace />;

  const onSubmit = form.handleSubmit(async (v) => {
    setFailure(null);
    try {
      await signUp({ name: v.name, email: v.email, password: v.password, locale, accept: { terms: true, privacy: true } });
      navigate('/cont/verificare', { state: { email: v.email } });
    } catch (e) { setFailure(e instanceof AuthError ? e.failure : 'network'); }
  });

  return (
    <>
      <h1 className={css.title}>{t('create.title')}</h1>
      <p className={css.intro}>{t('create.intro')}</p>
      <ErrorBanner failure={failure} />
      <form className={css.form} onSubmit={(e) => void onSubmit(e)} noValidate>
        <FormTextField control={form.control} name="name" label={t('fields.name')} helper={t('fields.nameHelper')} autoComplete="nickname" maxLength={60} />
        <FormTextField control={form.control} name="email" label={t('fields.email')} type="email" autoComplete="email" maxLength={254} />
        <FormTextField control={form.control} name="password" label={t('fields.password')} helper={t('fields.passwordHelper')} type="password" autoComplete="new-password" maxLength={128} />
        {(['terms', 'privacy'] as const).map((doc) => (
          <Controller key={doc} control={form.control} name={doc} render={({ field, fieldState }) => (
            <ConsentCheckbox name={doc} checked={field.value === true} onChange={(v) => field.onChange(v)}
              label={t(doc === 'terms' ? 'create.acceptTerms' : 'create.acceptPrivacy')} note={t('create.documentPending')}
              error={fieldState.error?.message ? t(fieldState.error.message as 'errors.unknown') : undefined} />
          )} />
        ))}
        <Button type="submit" disabled={form.formState.isSubmitting}>{t('create.submit')}</Button>
      </form>
      <p className={css.note}>{t('create.haveAccount')} <TextLink to="/cont/autentificare">{t('create.signIn')}</TextLink></p>
    </>
  );
}
