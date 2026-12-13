import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { resendVerification } from '@/platform/session/authApi';
import { Button } from '@/ui/Button';
import { StatusBanner } from '@/ui/adult/ErrorBanner';
import { TextLink } from '@/ui/TextLink';
import css from './account.module.css';

/** After sign-up (doc 22 §4): look in the inbox; send the message again. Says the same whether the address exists or not. */
export function CheckEmail() {
  const { t } = useTranslation('account');
  const email = (useLocation().state as { email?: string } | null)?.email;
  const [sent, setSent] = useState(false);
  return (
    <>
      <h1 className={css.title}>{t('verify.title')}</h1>
      <p className={css.intro}>{t('verify.body')}</p>
      {sent && <StatusBanner tone="info">{t('verify.resent')}</StatusBanner>}
      {email && <Button variant="secondary" onClick={() => { void resendVerification(email).catch(() => {}).finally(() => setSent(true)); }}>{t('verify.resend')}</Button>}
      <TextLink to="/cont/autentificare">{t('signIn.title')}</TextLink>
    </>
  );
}
