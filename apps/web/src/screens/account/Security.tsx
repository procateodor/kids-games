import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import {
  AuthError, currentSession, disableTwoFactor, enableTwoFactor, listSessions, revokeOtherSessions, revokeSession, verifyTotp, type AuthFailure,
} from '@/platform/session/authApi';
import { useSession } from '@/platform/session/sessionStore';
import { ME_KEY, useMe } from '@/platform/session/useMe';
import { Button } from '@/ui/Button';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { FormTextField } from '@/ui/adult/formBindings';
import { codeForm, passwordConfirmForm } from './forms';
import css from './account.module.css';

const failureOf = (e: unknown): AuthFailure => (e instanceof AuthError ? e.failure : 'network');

/** Security (doc 22 §4): the second factor (doc 17 §4) and the active sessions. */
export function Security() {
  const { t, i18n } = useTranslation('account');
  const signedIn = useSession((s) => !!s.profile);
  const me = useMe();
  const qc = useQueryClient();
  const [failure, setFailure] = useState<AuthFailure | null>(null);
  const [news, setNews] = useState<string | null>(null);
  const [mode, setMode] = useState<'idle' | 'confirm' | 'setup' | 'codes' | 'disable'>('idle');
  const [setup, setSetup] = useState<{ uri: string; secret: string; codes: string[] } | null>(null);
  const pw = useForm({ resolver: zodResolver(passwordConfirmForm), defaultValues: { password: '' } });
  const code = useForm({ resolver: zodResolver(codeForm), defaultValues: { code: '' } });
  const sessions = useQuery({ queryKey: ['accounts', 'sessions'], queryFn: async () => ({ list: await listSessions(), current: (await currentSession())?.session.token }) });

  if (!signedIn) return <Navigate to="/cont/autentificare" replace />;
  const enabled = me.data?.twoFactorEnabled ?? false;
  const fmt = (d: string) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'ro-RO', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(d));

  const onPassword = pw.handleSubmit(async (v) => {
    setFailure(null);
    try {
      if (mode === 'disable') {
        await disableTwoFactor(v.password);
        setMode('idle'); setNews(t('security.disabled'));
        await qc.invalidateQueries({ queryKey: ME_KEY });
      } else {
        const r = await enableTwoFactor(v.password);
        setSetup({ uri: r.totpURI, secret: new URL(r.totpURI).searchParams.get('secret') ?? '', codes: r.backupCodes });
        setMode('setup');
      }
      pw.reset();
    } catch (e) { setFailure(failureOf(e)); }
  });
  const onCode = code.handleSubmit(async (v) => {
    setFailure(null);
    try { await verifyTotp(v.code); setMode('codes'); code.reset(); await qc.invalidateQueries({ queryKey: ME_KEY }); } catch (e) { setFailure(failureOf(e)); }
  });
  const revoke = async (token?: string) => {
    setFailure(null);
    try { await (token ? revokeSession(token) : revokeOtherSessions()); await sessions.refetch(); } catch (e) { setFailure(failureOf(e)); }
  };

  return (
    <>
      <h1 className={css.title}>{t('security.title')}</h1>
      <ErrorBanner failure={failure} />
      {news && <StatusBanner>{news}</StatusBanner>}
      {me.data?.staff && !enabled && <StatusBanner tone="info">{t('security.staffNeedsTwoFactor')}</StatusBanner>}

      <section className={css.section} aria-labelledby="sec-2fa">
        <h2 id="sec-2fa" className={css.sectionTitle}>{t('security.twoFactor')}</h2>
        <p className={css.note} data-testid="two-factor-state">{t(enabled ? 'security.twoFactorOn' : 'security.twoFactorOff')}</p>
        {mode === 'idle' && (
          <div><Button variant="secondary" onClick={() => { setNews(null); setMode(enabled ? 'disable' : 'confirm'); }}>{t(enabled ? 'security.disable' : 'security.enable')}</Button></div>
        )}
        {(mode === 'confirm' || mode === 'disable') && (
          <form className={css.form} onSubmit={(e) => void onPassword(e)} noValidate>
            <p className={css.note}>{t('security.confirmPassword')}</p>
            <FormTextField control={pw.control} name="password" label={t('fields.password')} type="password" autoComplete="current-password" maxLength={128} />
            <Button type="submit" disabled={pw.formState.isSubmitting}>{t(mode === 'disable' ? 'security.disable' : 'security.enable')}</Button>
          </form>
        )}
        {mode === 'setup' && setup && (
          <form className={css.form} onSubmit={(e) => void onCode(e)} noValidate>
            <p className={css.note}>{t('security.setupKey')}</p>
            <p className={css.note}>{t('security.setupKeyLabel')}</p>
            <p className={css.mono} data-testid="totp-secret">{setup.secret}</p>
            <a className={css.link} href={setup.uri}>{t('security.setupLink')}</a>
            <FormTextField control={code.control} name="code" label={t('fields.code')} helper={t('fields.codeHelper')} autoComplete="one-time-code" maxLength={6} />
            <Button type="submit" disabled={code.formState.isSubmitting}>{t('security.verify')}</Button>
          </form>
        )}
        {mode === 'codes' && setup && (
          <>
            <StatusBanner>{t('security.enabled')}</StatusBanner>
            <h3 className={css.sectionTitle}>{t('security.backupTitle')}</h3>
            <p className={css.note}>{t('security.backupBody')}</p>
            <ul className={css.codes}>{setup.codes.map((c) => <li key={c} className={css.mono}>{c}</li>)}</ul>
            <div><Button onClick={() => { setSetup(null); setMode('idle'); }}>{t('security.backupDone')}</Button></div>
          </>
        )}
      </section>

      <section className={css.section} aria-labelledby="sec-sessions">
        <h2 id="sec-sessions" className={css.sectionTitle}>{t('security.sessions')}</h2>
        <p className={css.note}>{t('security.sessionsHelper')}</p>
        <ul className={css.sessions}>
          {(sessions.data?.list ?? []).map((s) => (
            <li key={s.id} className={css.session}>
              <span>
                {s.token === sessions.data?.current ? <strong>{t('security.thisDevice')}</strong> : (s.userAgent ?? '—')}
                <br /><span className={css.note}>{t('security.since', { date: fmt(s.createdAt) })}</span>
              </span>
              {s.token !== sessions.data?.current && <Button variant="quiet" size="sm" onClick={() => void revoke(s.token)}>{t('security.revoke')}</Button>}
            </li>
          ))}
        </ul>
        {(sessions.data?.list.length ?? 0) > 1 && <div><Button variant="secondary" onClick={() => void revoke()}>{t('security.revokeOthers')}</Button></div>}
      </section>
    </>
  );
}
