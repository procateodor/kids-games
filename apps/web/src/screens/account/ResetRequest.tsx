import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { AuthError, requestReset, type AuthFailure } from '@/platform/session/authApi';
import { Button } from '@/ui/Button';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { FormTextField } from '@/ui/adult/formBindings';
import { TextLink } from '@/ui/TextLink';
import { emailForm } from './forms';
import css from './account.module.css';

/** Ask for a reset link (doc 22 §4). The answer is the same for every address. */
export function ResetRequest() {
  const { t } = useTranslation('account');
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [sent, setSent] = useState(false);
  // The address already typed on the sign-in page comes along (router state, never the URL).
  const typed = (useLocation().state as { email?: unknown } | null)?.email;
  const form = useForm({ resolver: zodResolver(emailForm), defaultValues: { email: typeof typed === 'string' ? typed : '' } });
  const onSubmit = form.handleSubmit(async (v) => {
    setFailure(null);
    try { await requestReset(v.email); setSent(true); } catch (e) { setFailure(e instanceof AuthError ? e.failure : 'network'); }
  });
  return (
    <>
      <h1 className={css.title}>{t('reset.title')}</h1>
      <p className={css.intro}>{t('reset.intro')}</p>
      <ErrorBanner failure={failure} />
      {sent && <StatusBanner tone="info">{t('reset.sent')}</StatusBanner>}
      <form className={css.form} onSubmit={(e) => void onSubmit(e)} noValidate>
        <FormTextField control={form.control} name="email" label={t('fields.email')} type="email" autoComplete="email" maxLength={254} />
        <Button type="submit" disabled={form.formState.isSubmitting}>{t('reset.submit')}</Button>
      </form>
      <TextLink to="/cont/autentificare">{t('signIn.title')}</TextLink>
    </>
  );
}
