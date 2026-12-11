import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { AccountMenu } from '@/ui/adult/AccountMenu';
import { AdultProviders } from '@/ui/adult/AdultProviders';
import { useGate } from '@/platform/session/gate';
import { useSession } from '@/platform/session/sessionStore';
import { signOut } from '@/platform/session/signOut';
import { showToast } from '@/ui/toastStore';
import { AdultGate } from './AdultGate';
import css from './account.module.css';

/**
 * Pages reached from an e-mail open without the gate (doc 22 §2.6): the person clicked a link sent to their own inbox.
 * Verification and magic-link landings carry `verificat=1` or `link=1`; the reset page carries its token; an
 * invitation into a school asks again for the account's own session before anything changes.
 */
export const fromEmail = (pathname: string, search: string) =>
  pathname === '/cont/parola-noua' || pathname === '/cont/invitatie' || (pathname === '/cont' && /[?&](verificat|link)=1\b/.test(search));

/** The adult area (doc 22 §1–§2): behind the gate, with its own bar; closing it again when the adult leaves. */
export function AdultArea() {
  const { t } = useTranslation('account');
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const passed = useGate((g) => g.passed);
  const profile = useSession((s) => s.profile);
  const open = passed || fromEmail(pathname, search);

  useEffect(() => { if (open && !passed) useGate.setState({ passed: true }); }, [open, passed]);
  useEffect(() => () => useGate.getState().close(), []);

  const onMenu = async (id: 'home' | 'security' | 'signOut') => {
    if (id === 'home') navigate('/cont');
    else if (id === 'security') navigate('/cont/securitate');
    else {
      const reached = await signOut();
      showToast({ tone: 'success', text: t(reached ? 'home.signedOut' : 'home.signedOutOffline') });
      navigate('/cont/autentificare', { replace: true });
    }
  };

  return (
    <AdultProviders>
      <div className={css.area}>
        <header className={css.bar}>
          <Link className={css.link} to="/jocuri">{t('area.back')}</Link>
          <p className={css.barTitle}>{t('area.title')}</p>
          {open && profile && <AccountMenu name={profile.name} onAction={(id) => void onMenu(id)} />}
        </header>
        <main id="main" className={css.main}>
          {open ? <Outlet /> : <AdultGate />}
        </main>
      </div>
    </AdultProviders>
  );
}
