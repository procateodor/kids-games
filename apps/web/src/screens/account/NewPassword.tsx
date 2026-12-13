import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { AuthError, resetPassword, type AuthFailure } from '@/platform/session/authApi';
import { useSession } from '@/platform/session/sessionStore';
import { Button } from '@/ui/Button';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { FormTextField } from '@/ui/adult/formBindings';
import { TextLink } from '@/ui/TextLink';
import { newPasswordForm } from './forms';
import css from './account.module.css';

/** The page the reset e-mail opens (doc 22 §2.6: no gate). Every session ends with the change, this one included. */
export function NewPassword() {
  const { t } = useTranslation('account');
  const [params] = useSearchParams();
  const token = params.get('token');
  const linkError = params.get('error');
  const [failure, setFailure] = useState<AuthFailure | null>(linkError ? 'invalidToken' : null);
  const [done, setDone] = useState(false);
  const form = useForm({ resolver: zodResolver(newPasswordForm), defaultValues: { password: '' } });
  const onSubmit = form.handleSubmit(async (v) => {
    if (!token) return;
    setFailure(null);
    try {
      await resetPassword(token, v.password);
      useSession.getState().clear(false);
      setDone(true);
    } catch (e) { setFailure(e instanceof AuthError ? e.failure : 'network'); }
  });
  return (
    <>
      <h1 className={css.title}>{t('reset.newTitle')}</h1>
      <ErrorBanner failure={failure} />
      {done ? (
        <>
          <StatusBanner>{t('reset.newDone')}</StatusBanner>
          <TextLink to="/cont/autentificare">{t('signIn.title')}</TextLink>
        </>
      ) : token && !linkError ? (
        <form className={css.form} onSubmit={(e) => void onSubmit(e)} noValidate>
          <FormTextField control={form.control} name="password" label={t('fields.newPassword')} helper={t('fields.passwordHelper')} type="password" autoComplete="new-password" maxLength={128} />
          <Button type="submit" disabled={form.formState.isSubmitting}>{t('reset.newSubmit')}</Button>
        </form>
      ) : (
        <>
          {!linkError && <p className={css.intro}>{t('reset.missingToken')}</p>}
          <TextLink to="/cont/resetare">{t('reset.title')}</TextLink>
        </>
      )}
    </>
  );
}
