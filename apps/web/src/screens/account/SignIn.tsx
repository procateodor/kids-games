import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { fetchMe } from '@/platform/api/client';
import { useBootstrap } from '@/platform/api/useBootstrap';
import { AuthError, googleStart, sendMagicLink, signInPassword, verifyTotp, type AuthFailure } from '@/platform/session/authApi';
import { useSession } from '@/platform/session/sessionStore';
import { establish } from '@/platform/session/useMe';
import { Button } from '@/ui/Button';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { FormTextField } from '@/ui/adult/formBindings';
import { codeForm, emailField, signInForm } from './forms';
import css from './account.module.css';

const failureOf = (e: unknown): AuthFailure => (e instanceof AuthError ? e.failure : 'network');

/** Where to go after signing in: only a page of the adult area of this app (no other origin, no protocol-relative path). */
export const returnTo = (v: string | null) => (v && /^\/(cont|scoala|conecteaza|planuri|admin)(\/[\w-]*)*(\?[\w=&%-]*)?$/.test(v) ? v : '/cont');

/** Sign in (doc 22 §4): password, a magic link, or Google when configured; a second factor when the account has one. */
export function SignIn() {
  const { t } = useTranslation('account');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const back = returnTo(params.get('inapoi'));
  const signedIn = useSession((s) => !!s.profile);
  const bootstrap = useBootstrap();
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [news, setNews] = useState<string | null>(null);
  const [step, setStep] = useState<'password' | 'code'>('password');
  const form = useForm({ resolver: zodResolver(signInForm), defaultValues: { email: '', password: '' } });
  const code = useForm({ resolver: zodResolver(codeForm), defaultValues: { code: '' } });

  if (signedIn && step === 'password') return <Navigate to={back} replace />;

  const finish = async () => { establish(await fetchMe()); navigate(back, { replace: true }); };

  const onPassword = form.handleSubmit(async (v) => {
    setFailure(null); setNews(null);
    try {
      const res = await signInPassword(v);
      if (res?.twoFactorRedirect) setStep('code');
      else await finish();
    } catch (e) { setFailure(failureOf(e)); }
  });
  const onCode = code.handleSubmit(async (v) => {
    setFailure(null);
    try { await verifyTotp(v.code); await finish(); } catch (e) { setFailure(failureOf(e)); }
  });
  const onMagic = async () => {
    setFailure(null); setNews(null);
    const email = emailField.safeParse(form.getValues('email'));
    if (!email.success) { form.setError('email', { message: email.error.issues[0]?.message ?? 'errors.email' }); return; }
    try { await sendMagicLink(email.data); setNews(t('signIn.magicSent')); } catch (e) { setFailure(failureOf(e)); }
  };
  const onGoogle = async () => {
    setFailure(null);
    try { const { url } = await googleStart(); if (url) window.location.assign(url); } catch (e) { setFailure(failureOf(e)); }
  };

  if (step === 'code') {
    return (
      <>
        <h1 className={css.title}>{t('signIn.secondFactorTitle')}</h1>
        <p className={css.intro}>{t('signIn.secondFactorIntro')}</p>
        <ErrorBanner failure={failure} />
        <form className={css.form} onSubmit={(e) => void onCode(e)} noValidate>
          <FormTextField control={code.control} name="code" label={t('fields.code')} helper={t('fields.codeHelper')} autoComplete="one-time-code" maxLength={6} />
          <Button type="submit" disabled={code.formState.isSubmitting}>{t('signIn.secondFactorSubmit')}</Button>
        </form>
      </>
    );
  }

  return (
    <>
      <h1 className={css.title}>{t('signIn.title')}</h1>
      <p className={css.intro}>{t('signIn.intro')}</p>
      <ErrorBanner failure={failure} />
      {news && <StatusBanner tone="info">{news}</StatusBanner>}
      <form className={css.form} onSubmit={(e) => void onPassword(e)} noValidate>
        <FormTextField control={form.control} name="email" label={t('fields.email')} type="email" autoComplete="email" maxLength={254} />
        <FormTextField control={form.control} name="password" label={t('fields.password')} type="password" autoComplete="current-password" maxLength={128} />
        <Button type="submit" disabled={form.formState.isSubmitting}>{t('signIn.submit')}</Button>
      </form>
      <Button variant="secondary" onClick={() => void onMagic()}>{t('signIn.magicLink')}</Button>
      {bootstrap.data?.auth.google && (
        <>
          <p className={css.divider}>{t('signIn.or')}</p>
          <Button variant="secondary" onClick={() => void onGoogle()}>{t('signIn.google')}</Button>
        </>
      )}
      <div className={css.links}>
        <Link className={css.link} to="/cont/resetare" state={{ email: form.getValues('email') }}>{t('signIn.forgot')}</Link>
        <p className={css.note}>{t('signIn.noAccount')} <Link className={css.link} to="/cont/creare">{t('signIn.create')}</Link></p>
        <p className={css.note}>{t('signIn.board')} <Link className={css.link} to="/conecteaza">{t('signIn.boardLink')}</Link></p>
      </div>
    </>
  );
}
