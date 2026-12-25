import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { AccountMenu } from '@/ui/adult/AccountMenu';
import { AdultProviders } from '@/ui/adult/AdultProviders';
import { AdultScope } from '@/ui/adult/AdultScope';
import { useGate } from '@/platform/session/gate';
import { useSession } from '@/platform/session/sessionStore';
import { signOut } from '@/platform/session/signOut';
import { showToast } from '@/ui/toastStore';
import { TextLink } from '@/ui/TextLink';
import { Frame } from '@/screens/Family/Frame';
import { Gate } from '@/screens/Family/Gate';
import { useGateGuard } from '@/screens/Family/guard';
import css from './account.module.css';
import { openCommands } from '@/ui/commands/CommandHost';
import { Button } from '@/ui/Button';

/**
 * Pages reached from an e-mail open without the gate (doc 22 §2.6), and only when the link carries what was sent to
 * the inbox: the reset page its token, an invitation its id (which still asks for the account's own session before
 * anything changes). The exemption opens that one page, never the rest of the area (doc 21 threat T21). A bare
 * `/cont?verificat=1` or `?link=1` carries no token and is gated like any other address (DECISIONS.md D-099).
 */
export function fromEmail(pathname: string, search: string): boolean {
  const q = new URLSearchParams(search);
  return (pathname === '/cont/parola-noua' && !!q.get('token')) || (pathname === '/cont/invitatie' && !!q.get('id'));
}

/** The pages shared with the static site (screens/Family) come in the library's look, with a frame of their own. */
const SHARED = /^\/cont\/(autentificare|creare|verificare|resetare|parola-noua|inapoi|jucatori|progres)\/?$/;

/**
 * The adult area (doc 22 §1–§2): behind the gate, with its own bar; closing it again when the adult leaves. Its root is
 * an AdultScope (`data-adult`): the buttons of every adult page, school and back office page are paper (D-105).
 */
export function AdultArea() {
  const { t } = useTranslation('account');
  const { t: tShell } = useTranslation('shell');
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const passed = useGate((g) => g.passed);
  const profile = useSession((s) => s.profile);
  const open = passed || fromEmail(pathname, search);

  useEffect(() => () => useGate.getState().close(), []);
  // (a board waits on its pairing page for as long as it takes, and nothing of the account is on it)
  useGateGuard(!/^\/conecteaza/.test(pathname));

  const onMenu = async (id: 'home' | 'security' | 'signOut') => {
    if (id === 'home') navigate('/cont');
    else if (id === 'security') navigate('/cont/securitate');
    else {
      const reached = await signOut();
      showToast({ tone: 'success', text: t(reached ? 'home.signedOut' : 'home.signedOutOffline') });
      navigate('/cont/autentificare', { replace: true });
    }
  };

  if (!open) return <Frame><Gate /></Frame>;
  if (SHARED.test(pathname)) return <Frame><Outlet /></Frame>;
  return (
    <AdultProviders>
      <AdultScope className={css.area}>
        <header className={css.bar}>
          <TextLink to="/jocuri">{t('area.back')}</TextLink>
          <p className={css.barTitle}>{t('area.title')}</p>
          <Button size="sm" variant="secondary" icon="search" onClick={openCommands}
            aria-keyshortcuts="Control+K Meta+K">{tShell('commands.button')}</Button>
          {profile && <AccountMenu name={profile.name} onAction={(id) => void onMenu(id)} />}
        </header>
        <main id="main" className={css.main}>
          <Outlet />
        </main>
      </AdultScope>
    </AdultProviders>
  );
}
