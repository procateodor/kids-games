import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/platform/settings/settingsStore';
import { useSession } from '@/platform/session/sessionStore';
import { useDevice } from '@/platform/session/deviceStore';
import { getI18n } from '@/platform/i18n/init';
import { ClassroomSwitch } from './ClassroomSwitch';
import { LanguageSwitch } from './LanguageSwitch';
import { IconButton } from './Button';
import { Icon, type IconName } from './icons/Icon';
import { useFullscreenState } from './useFullscreenState';
import { OfflineBadge } from './OfflineBadge';
import css from './AppHeader.module.css';

const SettingsSheet = lazy(() => import('./SettingsSheet'));
/** Platform build only (doc 15 §3): the sync badge and its words come with the `account` catalogue. */
const SyncStatusBadge = import.meta.env.VITE_PLATFORM === 'on'
  ? lazy(async () => { await getI18n().loadNamespaces('account'); return import('./SyncStatusBadge'); })
  : null;
function SyncBadgeSlot() {
  const adult = useSession((s) => !!s.profile);
  const paired = useDevice((s) => !!s.device);
  const signedIn = adult || paired;
  const synced = useSettings((s) => s.activeClassId !== 'local' && !s.classroomMode);
  return signedIn && synced && SyncStatusBadge ? <Suspense fallback={null}><SyncStatusBadge /></Suspense> : null;
}

const NAV: Array<{ to: string; key: 'games' | 'album' | 'progress'; icon: IconName }> = [
  { to: '/jocuri', key: 'games', icon: 'home' },
  { to: '/album', key: 'album', icon: 'sticker' },
  { to: '/progres', key: 'progress', icon: 'levels' },
];

/** On every route except Play (doc 04 §C.1). On `compact` the navigation moves to a bottom bar. */
export function AppHeader() {
  const { t } = useTranslation('shell');
  // `?diag=1` opens Settings with the diagnostics panel (doc 11 §D.4).
  const [settingsOpen, setSettingsOpen] = useState(() => typeof location !== 'undefined' && new URLSearchParams(location.search).get('diag') === '1');
  const [scrolled, setScrolled] = useState(false);
  const classroom = useSettings((s) => s.classroomMode);
  const fs = useFullscreenState();
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <>
      <header className={css.header} data-scrolled={scrolled || undefined}>
        <div className={css.inner}>
          <Link to="/jocuri" className={css.brand} aria-label={t('nav.home')}>
            <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true"><path d="M6 26C6 14 14 6 26 6c0 12-8 20-20 20z" fill="var(--success-500)" /><path d="M8 24 20 12" stroke="var(--white)" strokeWidth="2.5" strokeLinecap="round" /></svg>
            <span>Poiana</span>
          </Link>
          <nav aria-label={t('nav.label')} className={css.nav}>
            {NAV.map((n) => <NavLink key={n.to} to={n.to} className={css.pill}>{t(`nav.${n.key}`)}</NavLink>)}
          </nav>
          <div className={css.tools}>
            <OfflineBadge />
            {SyncStatusBadge && <SyncBadgeSlot />}
            <span className={css.wide}><ClassroomSwitch /></span>
            <span className={css.narrow}><ClassroomSwitch compact /></span>
            {fs.enabled && (fs.on || classroom) && (
              <IconButton icon={fs.on ? 'fullscreen-exit' : 'fullscreen'} aria-label={t(fs.on ? 'header.fullscreenExit' : 'header.fullscreen')} onClick={fs.toggle} />
            )}
            <span className={css.wide}><LanguageSwitch variant="menu" /></span>
            <IconButton icon="settings" data-testid="header-settings" aria-label={t('header.settings')} onClick={() => setSettingsOpen(true)} />
          </div>
        </div>
      </header>
      <nav aria-label={t('nav.label')} className={css.bottom}>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} className={css.tab}><Icon name={n.icon} size={24} /><span>{t(`nav.${n.key}`)}</span></NavLink>
        ))}
      </nav>
      {settingsOpen && <Suspense fallback={null}><SettingsSheet open onClose={() => setSettingsOpen(false)} /></Suspense>}
    </>
  );
}
