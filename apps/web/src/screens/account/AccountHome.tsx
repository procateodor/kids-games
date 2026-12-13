import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { ApiError, NetworkError, patchMe } from '@/platform/api/client';
import { resendVerification } from '@/platform/session/authApi';
import { useDevice } from '@/platform/session/deviceStore';
import { useSession } from '@/platform/session/sessionStore';
import { signOut } from '@/platform/session/signOut';
import { ME_KEY, useMe, establish } from '@/platform/session/useMe';
import { Button } from '@/ui/Button';
import { LanguageSwitch } from '@/ui/LanguageSwitch';
import { Loader } from '@/ui/Loader';
import { ThemeSwitch } from '@/ui/ThemeSwitch';
import { ErrorBanner, StatusBanner } from '@/ui/adult/ErrorBanner';
import { FormTextField } from '@/ui/adult/formBindings';
import { showToast } from '@/ui/toastStore';
import { nameForm } from './forms';
import { ConsentRefresh } from './components/ConsentRefresh';
import css from './account.module.css';

/**
 * Account home (doc 22 §4): profile, language and appearance, security, privacy (a placeholder until Phase 19), sign
 * out. Works offline from the stored profile; a session that ended elsewhere goes back to sign-in.
 */
export function AccountHome() {
  const { t } = useTranslation('account');
  const { t: tShell } = useTranslation('shell');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const qc = useQueryClient();
  const profile = useSession((s) => s.profile);
  const paired = useDevice((s) => !!s.device);
  const me = useMe(!!profile || !paired);
  const [saved, setSaved] = useState(false);
  const [resent, setResent] = useState(false);
  // While signing out the session empties before the handler navigates: hold a loader, or the guard below would send
  // the adult to the sign-in page instead of back to the games.
  const [leaving, setLeaving] = useState(false);
  const form = useForm({ resolver: zodResolver(nameForm), values: { name: me.data?.name ?? profile?.name ?? '' } });
  useEffect(() => { setSaved(false); }, [profile?.name]);

  // A paired board has no adult signed in (doc 17 §7): its adult area is the board's own connection page.
  if (!profile && paired) return <Navigate to="/conecteaza" replace />;
  if (leaving) return <Loader text={tShell('boot.loading')} />;
  const ended = me.error instanceof ApiError && me.error.code === 'auth.required';
  if (ended || (!profile && !me.data && !me.isPending)) return <Navigate to="/cont/autentificare" replace />;
  if (!profile && me.isPending) return <Loader text={tShell('boot.loading')} />;
  const offline = me.error instanceof NetworkError;
  const name = me.data?.name ?? profile?.name ?? '';

  const onSave = form.handleSubmit(async (v) => {
    setSaved(false);
    try { const next = await patchMe({ name: v.name }); qc.setQueryData(ME_KEY, next); establish(next); setSaved(true); } catch { /* the banner below shows the network state */ }
  });
  const onSignOut = async () => {
    setLeaving(true);
    let reached: boolean;
    try { reached = await signOut(); } catch {
      // Not signed out for sure: stay here, say so, and let the adult try again (never leave the page as if done).
      setLeaving(false);
      showToast({ tone: 'warning', text: t('home.signOutFailed') });
      return;
    }
    showToast({ tone: 'success', text: t(reached ? 'home.signedOut' : 'home.signedOutOffline') });
    navigate('/jocuri', { replace: true });
  };

  return (
    <>
      <h1 className={css.title}>{t('home.title')}</h1>
      {params.get('verificat') === '1' && me.data?.emailVerified && <StatusBanner>{t('verify.done')}</StatusBanner>}
      <p className={css.intro} data-testid="account-hello">{t('home.hello', { name })}</p>
      {!offline && <ConsentRefresh />}
      {offline && <ErrorBanner failure="network" />}
      {offline && <p className={css.note}>{t('home.offline')}</p>}

      <section className={css.section} aria-labelledby="acc-profile">
        <h2 id="acc-profile" className={css.sectionTitle}>{t('home.profile')}</h2>
        <form className={css.form} onSubmit={(e) => void onSave(e)} noValidate>
          <FormTextField control={form.control} name="name" label={t('fields.name')} helper={t('fields.nameHelper')} maxLength={60} />
          <div className={css.row}>
            <Button type="submit" variant="secondary" disabled={offline || form.formState.isSubmitting}>{t('home.save')}</Button>
            {saved && <span role="status">{t('home.saved')}</span>}
          </div>
        </form>
        {me.data && (
          <div>
            <p className={css.note}>{t('home.emailLabel')}</p>
            <p>{me.data.email}</p>
            {!me.data.emailVerified && (
              <>
                <p className={css.note}>{t('home.unverified')}</p>
                {resent ? <StatusBanner tone="info">{t('verify.resent')}</StatusBanner>
                  : <Button variant="quiet" onClick={() => { void resendVerification(me.data.email).catch(() => {}).finally(() => setResent(true)); }}>{t('verify.resend')}</Button>}
              </>
            )}
          </div>
        )}
      </section>

      <section className={css.section} aria-labelledby="acc-classes">
        <h2 id="acc-classes" className={css.sectionTitle}>{t('home.classes')}</h2>
        <p className={css.note}>{t('home.classesHelper')}</p>
        <ul className={css.links}>
          <li><Link className={css.link} to="/cont/clase">{t('home.classesLink')}</Link></li>
          <li><Link className={css.link} to="/cont/copii">{t('home.childrenLink')}</Link></li>
          <li><Link className={css.link} to="/cont/dispozitive">{t('home.devicesLink')}</Link></li>
          <li><Link className={css.link} to="/scoala">{t('home.schoolLink')}</Link></li>
        </ul>
      </section>

      <section className={css.section} aria-labelledby="acc-plans">
        <h2 id="acc-plans" className={css.sectionTitle}>{t('home.plans')}</h2>
        <ul className={css.links}>
          <li><Link className={css.link} to="/planuri" data-testid="plans-link">{t('home.plansLink')}</Link></li>
          <li><Link className={css.link} to="/cont/abonament">{t('home.subscriptionLink')}</Link></li>
        </ul>
      </section>

      <section className={css.section} aria-labelledby="acc-prefs">
        <h2 id="acc-prefs" className={css.sectionTitle}>{t('home.preferences')}</h2>
        <p className={css.note}>{t('home.preferencesHelper')}</p>
        <LanguageSwitch variant="segmented" />
        <ThemeSwitch />
      </section>

      <section className={css.section} aria-labelledby="acc-security">
        <h2 id="acc-security" className={css.sectionTitle}>{t('home.security')}</h2>
        <Link className={css.link} to="/cont/securitate">{t('home.securityLink')}</Link>
      </section>

      <section className={css.section} aria-labelledby="acc-privacy">
        <h2 id="acc-privacy" className={css.sectionTitle}>{t('home.privacy')}</h2>
        <p className={css.note}>{t('home.privacyHelper')}</p>
        <Link className={css.link} to="/cont/date" data-testid="my-data-link">{t('home.privacyLink')}</Link>
      </section>

      <section className={css.section} aria-labelledby="acc-out">
        <h2 id="acc-out" className={css.sectionTitle}>{t('home.signOut')}</h2>
        <p className={css.note}>{t('home.signOutHelper')}</p>
        <div><Button variant="secondary" onClick={() => void onSignOut()}>{t('home.signOut')}</Button></div>
      </section>
      <p className={css.note}>{t('area.draftNote')}</p>
    </>
  );
}
